import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { LESSONS } from "@/lib/lessons";
import type { CompletedLesson } from "@/lib/lessons";

const schema = z.object({
  lessonId:  z.string(),
  wpm:       z.number().min(0).max(500),
  accuracy:  z.number().min(0).max(100),
});

/**
 * POST /api/lessons/complete
 * Marks a lesson as complete in the user's profile (upsert by lessonId).
 * Only saves if accuracy meets the lesson's passMark — but the UI has already
 * validated this; the API is lenient (saves regardless).
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const lesson = LESSONS.find((l) => l.id === parsed.data.lessonId);
  if (!lesson) return NextResponse.json({ error: "Unknown lesson" }, { status: 404 });

  // Fetch current completed_lessons
  const { data: profile, error: fetchErr } = await supabase
    .from("profiles")
    .select("completed_lessons")
    .eq("user_id", user.id)
    .single();

  if (fetchErr && fetchErr.code !== "PGRST116") {
    return NextResponse.json({ error: "Profile fetch failed" }, { status: 500 });
  }

  const existing = (profile?.completed_lessons ?? []) as CompletedLesson[];
  // Remove previous entry for this lesson and add new one
  const updated: CompletedLesson[] = [
    ...existing.filter((c) => c.id !== parsed.data.lessonId),
    {
      id:          parsed.data.lessonId,
      wpm:         parsed.data.wpm,
      accuracy:    parsed.data.accuracy,
      completedAt: new Date().toISOString(),
    },
  ];

  const { error: updateErr } = await supabase
    .from("profiles")
    .update({ completed_lessons: updated })
    .eq("user_id", user.id);

  if (updateErr) {
    return NextResponse.json({ error: "Failed to save progress" }, { status: 500 });
  }

  return NextResponse.json({ success: true, completedLessons: updated });
}
