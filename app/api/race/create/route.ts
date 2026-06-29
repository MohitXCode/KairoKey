import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";

const RACE_PASSAGE_PROMPTS = [
  "Generate a 60-80 word typing practice passage about technology or science. Use short, common words. Make it engaging. Output ONLY the passage text.",
  "Generate a 60-80 word typing practice passage about nature or exploration. Use vivid but simple language. Output ONLY the passage text.",
  "Generate a 60-80 word typing practice passage about history or culture. Keep sentences medium length. Output ONLY the passage text.",
  "Generate a 60-80 word typing practice passage about daily life or philosophy. Use clear, direct sentences. Output ONLY the passage text.",
];

const FALLBACK_PASSAGES = [
  "The quick brown fox jumps over the lazy dog. Programming is the art of telling a computer what to do. Every great developer was once a beginner who refused to give up and kept writing code every single day.",
  "Technology changes the world one keystroke at a time. The best way to predict the future is to invent it yourself. Speed and accuracy come with consistent practice and the courage to keep improving.",
  "In the age of information, typing is the most essential skill. Words travel faster than light across the internet. Every message sent connects two minds across vast distances in an instant.",
  "The human brain adapts to repeated tasks and builds muscle memory over time. Touch typing frees your eyes to focus on the content rather than the keyboard. Practice brings mastery within reach.",
];

/**
 * POST /api/race/create
 * Creates a new race room with an AI-generated passage.
 * Body: { timer_seconds?: number | null }  — null/absent = passage mode
 * Returns the room ID for redirect to /race/[roomId].
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Parse optional body fields
  let timer_seconds: number | null = null;
  let topic: string | null = null;
  try {
    const body = await request.json() as { timer_seconds?: number | null; topic?: string };
    if (typeof body.timer_seconds === "number" && body.timer_seconds > 0) {
      timer_seconds = Math.min(body.timer_seconds, 60 * 60);
    }
    if (typeof body.topic === "string" && body.topic.trim().length > 0) {
      topic = body.topic.trim().slice(0, 100); // cap at 100 chars
    }
  } catch { /* optional — use defaults */ }

  // Fetch display name for the host
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .single();

  const displayName = profile?.display_name || user.email?.split("@")[0] || "Racer";

  // Generate passage — use custom topic if provided, otherwise random
  let passage = FALLBACK_PASSAGES[Math.floor(Math.random() * FALLBACK_PASSAGES.length)];
  try {
    const prompt = topic
      ? `Generate a 60-80 word typing practice passage about "${topic}". Use clear, engaging sentences with common words. Output ONLY the passage text, no labels or markdown.`
      : RACE_PASSAGE_PROMPTS[Math.floor(Math.random() * RACE_PASSAGE_PROMPTS.length)];
    const result = await aiChat([
      { role: "system", content: "You generate short typing practice passages. Output ONLY the passage text, no labels or markdown." },
      { role: "user",   content: prompt },
    ]);
    const raw = result?.text;
    if (raw && raw.length > 30) {
      passage = raw.replace(/\n+/g, " ").trim();
    }
  } catch { /* use fallback */ }

  // Create room
  const { data: room, error: roomErr } = await supabase
    .from("race_rooms")
    .insert({ passage, host_id: user.id, max_players: 4, timer_seconds, topic })
    .select("id")
    .single();

  if (roomErr || !room) {
    return NextResponse.json({ error: "Failed to create room" }, { status: 500 });
  }

  // Auto-join host
  const { error: joinErr } = await supabase
    .from("race_participants")
    .insert({ room_id: room.id, user_id: user.id, display_name: displayName });

  if (joinErr) {
    return NextResponse.json({ error: "Failed to join room" }, { status: 500 });
  }

  return NextResponse.json({ roomId: room.id });
}
