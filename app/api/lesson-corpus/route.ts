import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";
import { LESSONS } from "@/lib/lessons";

const schema = z.object({
  lessonId: z.string(),
});

/**
 * POST /api/lesson-corpus
 * Generates a typing passage focused on the target keys of a specific lesson.
 * ~80-100 words, all real words, heavily featuring the lesson's target characters.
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
  if (!lesson) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  let prompt: string;

  if (lesson.id === "common-words") {
    prompt = `Generate a short typing practice passage of exactly 80-100 words using ONLY the 100 most common English words (the, is, are, was, were, be, been, have, has, had, do, does, did, will, would, could, should, may, might, and, or, but, if, while, that, this, these, those, a, an, in, on, at, to, of, for, with, about, from, by, up, out, as, it, he, she, they, we, you, I, my, your, our, their, his, her, not, all, one, two, some, more, can, just, like, know, time, good, come, go, see, way, man, new, get, make, look, think, say).
Output ONLY the plain text passage. No markdown, no titles.`;
  } else if (lesson.id === "speed-burst") {
    prompt = `Generate a short typing practice passage of exactly 80-100 words with common, easy-to-type words that flow naturally. Aim for high-frequency, short words (1-3 syllables) that can be typed quickly. Output ONLY the plain text passage. No markdown.`;
  } else if (lesson.targetKeys.length > 0) {
    const keys = lesson.targetKeys.map((k) => `"${k}"`).join(", ");
    prompt = `Generate a short typing practice passage of exactly 80-100 words. The passage MUST heavily feature these characters: ${keys}. Every sentence should contain multiple instances of these characters. Use real words and natural-sounding sentences. Output ONLY the plain text passage. No markdown, no titles.`;
  } else {
    prompt = `Generate a short typing practice passage of exactly 80-100 words on any interesting topic. Output ONLY the plain text passage. No markdown.`;
  }

  try {
    const text = await aiChat([
      {
        role: "system",
        content: "You are a typing lesson corpus generator. Generate natural-sounding passages for typing practice. Output ONLY the passage text — no titles, no labels, no markdown.",
      },
      { role: "user", content: prompt },
    ]);

    const clean = (text ?? "")
      .replace(/^#+\s+.*$/gm, "")
      .replace(/\*\*|__|`/g, "")
      .trim();

    if (!clean || clean.length < 20) throw new Error("Empty response");

    return NextResponse.json({ text: clean, lessonId: lesson.id });
  } catch (err) {
    console.error("[lesson-corpus]", err);
    // Fallback passages per lesson
    const FALLBACKS: Record<string, string> = {
      "home-row": "Ada asked a glad lass to add a salad. Jake had half a flask of dark ale. Gale shall ask a glad lad for a gadget. All glass falls as ashes fall.",
      "top-row": "Peter quit working yet wrote pretty quickly. Worry quite often powers true poetry. Every writer requires proper quiet to work effectively.",
      "bottom-row": "Max came back in a cave. Ben can swim and climb. Zack moved boxes next to the van. Vince never came back to Mexico.",
      "full-alphabet": "The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump.",
      "common-words": "We are all in this together and we will do our best to make it work. If you can think it you can do it. Every day is a new chance to be good.",
      "numbers": "In 2024 there were 10 items at 5 dollars each for a total of 50 dollars. Table 3 had 7 guests who ordered 12 dishes and 9 drinks.",
      "punctuation": "Hello, world! How are you? I am fine, thank you. Wait: is it really that simple? Yes, it is. Life's short; type fast.",
      "default": "The art of typing is the art of thinking. Practice every day and you will find your speed growing naturally.",
    };
    const fallbackText = FALLBACKS[lesson.id] ?? FALLBACKS["default"];
    return NextResponse.json({ text: fallbackText, lessonId: lesson.id, fallback: true });
  }
}
