import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";
import { getChapter } from "@/lib/curriculum/chapters";
import { getSubChapter } from "@/lib/curriculum/sub-chapters";
import { unitForChapter } from "@/lib/curriculum/gates";
import type { LessonType } from "@/lib/curriculum/sub-chapters";

const requestSchema = z.object({
  chapter: z.number().int().min(1).max(100),
  sub:     z.number().int().min(1).max(10),
});

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = requestSchema.safeParse({
    chapter: parseInt(searchParams.get("chapter") ?? "0"),
    sub:     parseInt(searchParams.get("sub")     ?? "0"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid params", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { chapter, sub } = parsed.data;

  const chapterDef = getChapter(chapter);
  if (!chapterDef) {
    return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  }

  const subDef = getSubChapter(chapter, sub);
  if (!subDef) {
    return NextResponse.json({ error: "Sub-chapter not found" }, { status: 404 });
  }

  // ── Access check: sub must be unlocked ────────────────────────────────────
  const { data: progress } = await supabase
    .from("curriculum_progress")
    .select("unlocked_chapters, unlocked_subs")
    .eq("user_id", user.id)
    .single();

  const unlockedChapters: number[] = progress?.unlocked_chapters ?? [1];
  const unlockedSubs: Record<string, number[]> = (progress?.unlocked_subs ?? {}) as Record<string, number[]>;
  const chapterKey = String(chapter);

  // Chapter must be unlocked first
  if (!unlockedChapters.includes(chapter) && chapter !== 1) {
    return NextResponse.json({ error: "Chapter not unlocked" }, { status: 403 });
  }

  // Sub 1 is always accessible if chapter is unlocked; others require prior sub cleared
  const subsForChapter = unlockedSubs[chapterKey] ?? [1];
  if (!subsForChapter.includes(sub)) {
    return NextResponse.json({ error: "Sub-chapter not yet unlocked" }, { status: 403 });
  }

  // ── Try pre-generated pool first ──────────────────────────────────────────
  const { data: rows } = await supabase
    .from("curriculum_content")
    .select("id, content_text")
    .eq("chapter", chapter)
    .eq("sub", sub)
    .limit(10);

  if (rows && rows.length > 0) {
    const row = rows[Math.floor(Math.random() * rows.length)];
    return NextResponse.json({
      content_text: row.content_text,
      chapter,
      sub,
      unit: unitForChapter(chapter),
      lesson_type: subDef.lesson_type,
      source: "pool",
    });
  }

  // ── Fallback: generate live ───────────────────────────────────────────────
  console.warn(`[sub-content] Pool empty for ch${chapter}/sub${sub} — generating live`);

  const result = await aiChat(
    [
      {
        role: "system",
        content:
          "You are a touch-typing curriculum generator. Output ONLY plain text suitable for typing practice. No markdown, no explanation, no quotation marks, no labels.",
      },
      {
        role: "user",
        content: buildSubPrompt(subDef.lesson_type, subDef.focus_chars, subDef.char_target, chapter, sub, chapterDef.title),
      },
    ],
    { maxTokens: 300, temperature: 0.9 }
  );

  if (!result) {
    return NextResponse.json({ error: "Content generation failed" }, { status: 503 });
  }

  return NextResponse.json({
    content_text: result.text,
    chapter,
    sub,
    unit: unitForChapter(chapter),
    lesson_type: subDef.lesson_type,
    source: "live",
  });
}

// ── Sub-chapter prompt builder ────────────────────────────────────────────────

function buildSubPrompt(
  lessonType: LessonType,
  focusChars: string,
  charTarget: string,
  chapter: number,
  sub: number,
  chapterTitle: string,
): string {
  const baseRule = `CRITICAL: Use ONLY characters from: "${focusChars}". No other characters allowed. Output exactly ${charTarget} of plain text — no markdown, no explanation.`;

  const typeRule: Record<LessonType, string> = {
    intro:
      `This is Lesson ${sub} of Chapter ${chapter} (${chapterTitle}). Focus on the first keys in the set. ` +
      `Generate very short, highly repetitive drills to build finger memory. ` +
      `Repeat individual characters and simple two-character patterns with spaces between. ` +
      `Pace: slow and deliberate.`,

    pairs:
      `This is Lesson ${sub} of Chapter ${chapter} (${chapterTitle}). Generate two-key and three-key combination drills. ` +
      `Pair adjacent characters from the set together repeatedly. ` +
      `Use pronounceable pseudo-words of 2-4 characters separated by spaces.`,

    words:
      `This is Lesson ${sub} of Chapter ${chapter} (${chapterTitle}). Generate pronounceable pseudo-words ` +
      `using the allowed characters. Words should be 3-6 characters long, separated by spaces. ` +
      `Varied combinations — not repetitive patterns.`,

    rhythm:
      `This is Lesson ${sub} of Chapter ${chapter} (${chapterTitle}). Generate words of consistent length (3-4 chars) ` +
      `designed for rhythmic typing. All words same length for steady cadence. ` +
      `Space-separated. Predictable, flowing rhythm.`,

    speed:
      `This is Lesson ${sub} of Chapter ${chapter} (${chapterTitle}). Generate short, punchy words (2-4 chars) ` +
      `in rapid succession. Designed for speed bursts. ` +
      `High variety — no word should repeat more than once.`,

    accuracy:
      `This is Lesson ${sub} of Chapter ${chapter} (${chapterTitle}). Generate challenging, dense combinations ` +
      `of the allowed characters. Include awkward bigrams. ` +
      `Longer words (5-8 chars). This tests precision under difficulty.`,

    assessment:
      `This is the FINAL assessment for Chapter ${chapter} (${chapterTitle}). ` +
      `Use ALL characters from the allowed set with natural frequency. ` +
      `Mix short and long words. No scaffolding — full chapter difficulty. ` +
      `This must cover the complete character set evenly.`,
  };

  return `${typeRule[lessonType]} ${baseRule}`;
}
