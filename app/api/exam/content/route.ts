import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { EXAM_MODULES } from "@/lib/exam/modules";
import { aiChat } from "@/lib/ai/provider";

const schema = z.object({
  module: z.number().int().min(0).max(3),
});

// Cache prevents regenerating identical content within the same request cycle
const PASSAGE_SYSTEM_PROMPT =
  "You are a strict exam typing corpus generator for a professional typing certification exam. " +
  "Output ONLY plain text suitable for typing — no markdown, no bullet points, no headings, no quotation marks around the text, no explanations. " +
  "The text must be continuous flowing prose. Do not number or label the passage.";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = schema.safeParse({
    module: parseInt(searchParams.get("module") ?? "-1"),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid module" }, { status: 400 });
  }

  const moduleDef = EXAM_MODULES[parsed.data.module];
  if (!moduleDef) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }

  // NOTE: Exam content is ALWAYS generated fresh — never from the pre-seeded pool.
  // This prevents candidates from memorising content by practicing the corpus.
  const userPrompt = buildExamPrompt(parsed.data.module, moduleDef.focus, moduleDef.passage_words);

  const result = await aiChat(
    [
      { role: "system", content: PASSAGE_SYSTEM_PROMPT },
      { role: "user",   content: userPrompt },
    ],
    { maxTokens: 600, temperature: 0.85 }
  );

  if (!result) {
    return NextResponse.json({ error: "Content generation failed" }, { status: 503 });
  }

  // Sanitise: remove markdown artifacts the AI may accidentally include
  const clean = result.text
    .replace(/^#{1,6}\s+/gm, "")    // headings
    .replace(/\*\*/g, "")            // bold
    .replace(/\*/g, "")              // italic
    .replace(/`{1,3}/g, "")          // code fences
    .replace(/^\s*[-*+]\s/gm, "")   // bullet points
    .replace(/^\s*\d+\.\s/gm, "")   // numbered lists
    .trim();

  return NextResponse.json({
    content_text: clean,
    module:       parsed.data.module,
    word_target:  moduleDef.passage_words,
  });
}

function buildExamPrompt(
  moduleIndex: number,
  focus: string,
  wordTarget: number,
): string {
  const strictness = [
    "This is a beginner-intermediate exam passage.",
    "This is an intermediate exam passage. No scaffolding.",
    "This is an advanced exam passage. High symbol density required.",
    "This is a master-level exam passage. Maximum complexity. No simplification.",
  ][moduleIndex];

  return [
    `Generate a ${wordTarget}-word exam typing passage.`,
    `Content focus: ${focus}`,
    strictness,
    "The passage must be novel — do not use famous quotes, well-known speeches, or passages that",
    "would be recognisable. Generate original content.",
    "Output the passage as a single block of continuous prose text. No labels, no headers,",
    "no line numbers. Exactly the text to be typed.",
  ].join(" ");
}
