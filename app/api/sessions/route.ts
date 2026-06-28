import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { minifyKeystrokeLog } from "@/lib/typing/keystroke-codec";
import { isSessionDuplicate } from "@/lib/redis-cache";

const sessionSchema = z.object({
  mode: z.enum(["code", "academic", "casual", "syntax", "custom", "topic", "interview", "compose", "quote", "lesson", "office"]),
  persona: z.enum(["coder", "office", "school"]).optional().default("coder"),
  wpm: z.number().min(0).max(500),
  accuracy: z.number().min(0).max(100),
  duration_ms: z.number().positive(),
  char_count: z.number().positive(),
  // Accept the full verbose shape OR the already-minified shape
  // (minification happens client-side before sending)
  keystroke_log: z.array(z.any()).max(5000).optional(),
  category_latency: z.record(z.string(), z.object({
    avgMs: z.number(),
    errorRate: z.number(),
    count: z.number(),
    totalLatencyMs: z.number(),
    errorCount: z.number(),
  })).optional(),
  finger_latency: z.record(z.string(), z.object({
    avgMs: z.number(),
    errorRate: z.number(),
    count: z.number(),
    totalLatencyMs: z.number(),
    errorCount: z.number(),
    mistypes: z.record(z.string(), z.number()),
  })).optional(),
  language: z.string().max(50).optional(),
  topic: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = sessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid session data", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // ── Dedup guard (Redis) ─────────────────────────────────
  // Prevent double-writes if client retries within 60 s
  const isDuplicate = await isSessionDuplicate(
    user.id,
    parsed.data.wpm,
    parsed.data.char_count
  );
  if (isDuplicate) {
    return NextResponse.json({ ok: true, deduplicated: true }, { status: 200 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: session, error } = await (supabase as any)
    .from("typing_sessions")
    .insert({
      user_id: user.id,
      mode: parsed.data.mode,
      persona: parsed.data.persona,
      wpm: parsed.data.wpm,
      accuracy: parsed.data.accuracy,
      duration_ms: parsed.data.duration_ms,
      char_count: parsed.data.char_count,
      keystroke_log: parsed.data.keystroke_log
        ? (minifyKeystrokeLog(parsed.data.keystroke_log as Parameters<typeof minifyKeystrokeLog>[0]) as unknown as import('@/lib/supabase/types').Json)
        : null,
      category_latency: (parsed.data.category_latency ?? null) as import('@/lib/supabase/types').Json | null,
      finger_latency: (parsed.data.finger_latency ?? null) as import('@/lib/supabase/types').Json | null,
      language: parsed.data.language ?? null,
      topic: parsed.data.topic ?? null,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to save session" }, { status: 500 });
  }
  if (!session) {
    return NextResponse.json({ error: "No session returned" }, { status: 500 });
  }

  // ── Storage optimisation: keep keystroke_log only for last 50 sessions ──
  // Permanently stored: wpm, accuracy, duration_ms, char_count,
  //                     category_latency, finger_latency, coach_summary
  // Pruned after 50 sessions: keystroke_log (the big JSON array)
  //
  // We null out keystroke_log on all sessions for this user that are NOT
  // in the 50 most recent by created_at. Fire-and-forget — a failure here
  // does not fail the request.
  try {
    // Fetch IDs of the 50 most recent sessions to keep their keystroke_log
    const { data: recentIds } = await (supabase as any)
      .from("typing_sessions")
      .select("id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (recentIds && recentIds.length === 20) {
      // Only prune once we have at least 50 sessions (no-op before that)
      const keepIds = (recentIds as { id: string }[]).map((r) => r.id);
      // PostgREST NOT IN format: (uuid1,uuid2,...) — no quotes around UUIDs
      const keepTuple = `(${keepIds.join(",")})`;
      await (supabase as any)
        .from("typing_sessions")
        .update({ keystroke_log: null })
        .eq("user_id", user.id)
        .not("id", "in", keepTuple)
        .not("keystroke_log", "is", null); // skip rows already pruned
    }
  } catch {
    // Non-fatal — prune failure never blocks the session save response
  }

  // ── Streak update + Personal Best check ─────────────────────
  // Runs after the session is saved. Non-fatal: failures never block the response.
  let streakResult = { current_streak: 0, longest_streak: 0, isNewPB: false, newPBWpm: 0 };
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: profile } = await (supabase as any)
      .from("profiles")
      .select("current_streak, longest_streak, last_practice_date, personal_bests")
      .eq("user_id", user.id)
      .single();

    if (profile) {
      // ── Streak calculation ────────────────────────────────
      const todayUTC = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
      const lastDate = profile.last_practice_date as string | null;

      let newStreak = profile.current_streak as number ?? 0;
      let newLongest = profile.longest_streak as number ?? 0;
      let updateStreak = false;

      if (lastDate === todayUTC) {
        // Already practiced today — no streak change needed
        newStreak = profile.current_streak;
      } else {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        if (lastDate === yesterday) {
          // Consecutive day — extend streak
          newStreak = (profile.current_streak as number) + 1;
        } else {
          // Gap — reset to 1
          newStreak = 1;
        }
        newLongest = Math.max(newLongest, newStreak);
        updateStreak = true;
      }

      // ── Personal Best check ───────────────────────────────
      const pbs = (profile.personal_bests as Record<string, number>) ?? {};
      const currentPB = pbs[parsed.data.mode] ?? 0;
      const isNewPB = parsed.data.wpm > currentPB;
      const newPBWpm = isNewPB ? parsed.data.wpm : currentPB;

      // Build update payload
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const updatePayload: Record<string, any> = {};
      if (isNewPB) {
        updatePayload.personal_bests = { ...pbs, [parsed.data.mode]: parsed.data.wpm };
      }
      if (updateStreak) {
        updatePayload.current_streak = newStreak;
        updatePayload.longest_streak = newLongest;
        updatePayload.last_practice_date = todayUTC;
      }

      if (Object.keys(updatePayload).length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any)
          .from("profiles")
          .update(updatePayload)
          .eq("user_id", user.id);
      }

      streakResult = { current_streak: newStreak, longest_streak: newLongest, isNewPB, newPBWpm };
    }
  } catch {
    // Non-fatal — streak/PB failure never blocks the session save response
  }

  return NextResponse.json({
    id: session.id,
    success: true,
    streak: streakResult.current_streak,
    longestStreak: streakResult.longest_streak,
    isNewPB: streakResult.isNewPB,
    newPBWpm: streakResult.newPBWpm,
  });
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 20), 100);
  const mode = url.searchParams.get("mode");

  let query = supabase
    .from("typing_sessions")
    .select("id, mode, persona, wpm, accuracy, duration_ms, char_count, coach_summary, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (mode) {
    query = query.eq("mode", mode);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
  }

  return NextResponse.json({ sessions: data });
}
