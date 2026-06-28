import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";
import { getChapter } from "@/lib/curriculum/chapters";
import { buildPrompt, lengthTarget } from "@/lib/curriculum/prompts";
import { unitForChapter } from "@/lib/curriculum/gates";
import type { CurriculumDifficulty } from "@/lib/supabase/types";

const requestSchema = z.object({
  chapter:    z.number().int().min(1).max(100),
  difficulty: z.enum(["easy", "medium", "hard", "boss"]),
});

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = requestSchema.safeParse({
    chapter:    parseInt(searchParams.get("chapter") ?? "0"),
    difficulty: searchParams.get("difficulty") ?? "medium",
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid params", details: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { chapter, difficulty } = parsed.data;

  // ── Server-side access check: chapter must be unlocked ────────────────
  const { data: progress } = await supabase
    .from("curriculum_progress")
    .select("unlocked_chapters, current_chapter")
    .eq("user_id", user.id)
    .single();

  // If no progress row, only chapter 1 is accessible
  const unlocked: number[] = progress?.unlocked_chapters ?? [1];
  const current: number    = progress?.current_chapter   ?? 1;

  if (!unlocked.includes(chapter) && chapter !== 1 && chapter > current) {
    return NextResponse.json({ error: "Chapter not yet unlocked" }, { status: 403 });
  }

  const chapterDef = getChapter(chapter);
  if (!chapterDef) {
    return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  }

  // ── Chapter 97: personal-weakness gauntlet — live adaptive generation ──
  if (chapter === 97) {
    return generateAdaptiveCh97(supabase, user.id, difficulty);
  }

  // ── All other chapters: serve from pre-generated pool ─────────────────
  const { data: rows, error: fetchError } = await supabase
    .from("curriculum_content")
    .select("id, content_text")
    .eq("chapter", chapter)
    .eq("difficulty", difficulty)
    .limit(20);

  if (fetchError) {
    console.error("[curriculum/content] DB fetch error:", fetchError.message);
    return NextResponse.json({ error: "Content unavailable" }, { status: 503 });
  }

  if (rows && rows.length > 0) {
    // Pick a random entry from the pool for variety
    const row = rows[Math.floor(Math.random() * rows.length)];
    return NextResponse.json({
      content_text: row.content_text,
      chapter,
      unit: unitForChapter(chapter),
      difficulty,
      source: "pool",
    });
  }

  // ── Fallback: pool is empty (before seed script ran) — generate live ───
  console.warn(`[curriculum/content] Pool empty for ch${chapter}/${difficulty} — generating live`);
  return generateLive(chapterDef, difficulty as CurriculumDifficulty);
}

// ── Live generation (fallback + Ch97) ────────────────────────────────────

async function generateLive(
  chapterDef: NonNullable<ReturnType<typeof getChapter>>,
  difficulty: CurriculumDifficulty,
) {
  const unit   = chapterDef.unit;
  const lTarget = lengthTarget(unit, difficulty);
  const msgs   = buildPrompt({
    chapter_number: chapterDef.chapter,
    unit,
    focus_chars:    chapterDef.focus_chars,
    difficulty,
    length_target:  lTarget,
  });

  const result = await aiChat(
    [{ role: "system", content: msgs.system }, { role: "user", content: msgs.user }],
    { maxTokens: 600, temperature: 0.9 },
  );

  if (!result) {
    return NextResponse.json({ error: "AI generation failed" }, { status: 503 });
  }

  return NextResponse.json({
    content_text: result.text,
    chapter:      chapterDef.chapter,
    unit,
    difficulty,
    source:       "live",
  });
}

async function generateAdaptiveCh97(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  difficulty: CurriculumDifficulty,
) {
  // Pull the user's worst-performing categories from recent sessions (§4.3 adaptive logic)
  const { data: sessions } = await supabase
    .from("typing_sessions")
    .select("finger_latency, category_latency")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  // Extract worst fingers/chars from finger_latency
  let focusChars = "full keyboard, focus on your personal weak spots";
  if (sessions && sessions.length > 0) {
    const allFingerData: Record<string, { errorRate: number }> = {};
    for (const s of sessions) {
      if (s.finger_latency && typeof s.finger_latency === "object") {
        for (const [finger, stats] of Object.entries(s.finger_latency as Record<string, { errorRate?: number; mostMistyped?: string }>)) {
          if (!allFingerData[finger]) allFingerData[finger] = { errorRate: 0 };
          allFingerData[finger].errorRate += (stats.errorRate ?? 0);
        }
      }
    }
    const weakFingers = Object.entries(allFingerData)
      .sort(([, a], [, b]) => b.errorRate - a.errorRate)
      .slice(0, 3)
      .map(([f]) => f);

    if (weakFingers.length > 0) {
      focusChars = `Characters typed by your weakest fingers: ${weakFingers.join(", ")}. ` +
        "Construct drills that heavily exercise those finger positions.";
    }
  }

  const msgs = buildPrompt({
    chapter_number: 97,
    unit:           10,
    focus_chars:    focusChars,
    difficulty,
    length_target:  lengthTarget(10, difficulty),
  });

  const result = await aiChat(
    [{ role: "system", content: msgs.system }, { role: "user", content: msgs.user }],
    { maxTokens: 700, temperature: 0.92 },
  );

  if (!result) {
    return NextResponse.json({ error: "Adaptive generation failed" }, { status: 503 });
  }

  return NextResponse.json({
    content_text: result.text,
    chapter:      97,
    unit:         10,
    difficulty,
    source:       "adaptive",
    focus_chars:  focusChars,
  });
}
