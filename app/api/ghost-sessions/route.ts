import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const postSchema = z.object({
  mode: z.enum(["code", "academic", "casual", "syntax", "custom", "topic", "interview", "compose"]),
  persona: z.enum(["coder", "college", "school"]).optional().default("coder"),
  wpm: z.number().min(0).max(500),
  replay_data: z.array(z.object({ c: z.string().max(5), t: z.number() })).max(5000),
  passage_hash: z.string().max(64),
});

// GET — fetch user's ghost for a mode+persona combo
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") ?? "code";
  const persona = url.searchParams.get("persona") ?? "coder";

  const { data } = await supabase
    .from("ghost_sessions")
    .select("id, wpm, replay_data, passage_hash, created_at")
    .eq("user_id", user.id)
    .eq("mode", mode)
    .eq("persona", persona)
    .single();

  return NextResponse.json({ ghost: data ?? null });
}

// POST — save a new ghost if it's a personal best
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const { mode, persona, wpm, replay_data, passage_hash } = parsed.data;

  // Check current personal best
  const { data: existing } = await supabase
    .from("ghost_sessions")
    .select("id, wpm")
    .eq("user_id", user.id)
    .eq("mode", mode)
    .eq("persona", persona)
    .single();

  const existingRow = existing as { id: string; wpm: number } | null;
  const isNewPB = !existingRow || wpm > existingRow.wpm;

  if (isNewPB) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("ghost_sessions").upsert({
      user_id: user.id,
      mode,
      persona,
      wpm,
      replay_data: replay_data as unknown as import('@/lib/supabase/types').Json,
      passage_hash,
    });
  }

  return NextResponse.json({ saved: isNewPB, previousBest: existingRow?.wpm ?? null });
}
