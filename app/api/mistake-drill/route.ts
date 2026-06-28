import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";

const schema = z.object({
  /** The 3-7 characters the user struggles with most, e.g. ["q","z","x","p"] */
  weakKeys: z.array(z.string().max(4)).min(1).max(10),
});

/**
 * POST /api/mistake-drill
 * Given a list of weak characters, generates a short (60-80 word) drill passage
 * that heavily features those characters so the user can practice them.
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

  const { weakKeys } = parsed.data;
  const keyList = weakKeys.map((k) => `"${k}"`).join(", ");

  const prompt = `Generate a short typing practice drill of exactly 60-80 words.
The drill MUST heavily feature these specific characters: ${keyList}.
Rules:
- Plain prose — no markdown, no titles, no bullet points
- Must read naturally (real words, real sentences)  
- Every sentence should contain multiple instances of the target characters
- Output ONLY the drill text, nothing else`;

  try {
    const text = await aiChat([
      {
        role: "system",
        content: "You are a typing drill generator. You create short, natural-sounding passages that feature specific characters many times. Output ONLY the drill text — no explanations, no labels.",
      },
      { role: "user", content: prompt },
    ]);

    if (!text || text.length < 20) {
      throw new Error("Empty response from AI");
    }

    // Trim and ensure no markdown leaks through
    const clean = text.replace(/^#+\s+.*$/gm, "").replace(/\*\*|__|`/g, "").trim();

    return NextResponse.json({ text: clean, weakKeys });
  } catch (err) {
    console.error("[mistake-drill]", err);
    // Fallback: return a generic drill
    return NextResponse.json({
      text: `Practice these tricky keys carefully. ${weakKeys.join(" ")} — focus on each keystroke. Precision builds speed over time. Type slowly, type accurately, then build pace.`,
      weakKeys,
      fallback: true,
    });
  }
}
