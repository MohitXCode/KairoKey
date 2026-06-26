import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";
import { checkAIRateLimit, getIP } from "@/lib/rate-limit";

const requestSchema = z.object({
  wpm: z.number().min(0).max(500),
  accuracy: z.number().min(0).max(100),
  category_latency: z.record(z.string(), z.object({
    avgMs: z.number(),
    errorRate: z.number(),
    count: z.number(),
  })),
  finger_latency: z.record(z.string(), z.object({
    avgMs: z.number(),
    errorRate: z.number(),
    count: z.number(),
    mistypes: z.record(z.string(), z.number()),
  })),
  duration_ms: z.number().positive(),
});

function ruleBasedFallback(
  wpm: number,
  accuracy: number,
  worstFinger: string | null,
  worstCategory: string | null
): string {
  if (accuracy < 90) {
    return `Accuracy at ${accuracy.toFixed(0)}% is your priority — raw speed improvement is blocked until errors drop below 5%. Slow down deliberately for the next 3 sessions.`;
  }
  if (worstFinger && worstCategory) {
    return `Your ${worstFinger} finger and ${worstCategory} keys are your two biggest drags this session at ${wpm} WPM. Focus your next practice on those specific characters.`;
  }
  return `Session logged at ${wpm} WPM and ${accuracy.toFixed(0)}% accuracy. Consistency across modes will reveal your specific weak spots over time.`;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const ip = getIP(request.headers);
  const rateLimitKey = user?.id ?? ip;

  const rateLimit = checkAIRateLimit(rateLimitKey, "coach-summary");
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid session data" }, { status: 400 });
  }

  const { wpm, accuracy, category_latency, finger_latency, duration_ms } = parsed.data;

  // Find worst finger (highest error rate weighted by count, minimum 3 keystrokes)
  const FINGER_LABELS: Record<string, string> = {
    lp: "left-pinky", lr: "left-ring", lm: "left-middle", li: "left-index",
    lt: "left-thumb", rt: "right-thumb", ri: "right-index", rm: "right-middle",
    rr: "right-ring", rp: "right-pinky",
  };

  const worstFingerEntry = Object.entries(finger_latency)
    .filter(([, stats]) => stats.count >= 3)
    .sort((a, b) => {
      const scoreA = a[1].avgMs * (1 + a[1].errorRate * 3);
      const scoreB = b[1].avgMs * (1 + b[1].errorRate * 3);
      return scoreB - scoreA;
    })[0];

  const worstCategoryEntry = Object.entries(category_latency)
    .filter(([, stats]) => stats.count >= 3)
    .sort((a, b) => {
      const scoreA = a[1].avgMs * (1 + a[1].errorRate * 3);
      const scoreB = b[1].avgMs * (1 + b[1].errorRate * 3);
      return scoreB - scoreA;
    })[0];

  const worstFinger = worstFingerEntry
    ? FINGER_LABELS[worstFingerEntry[0]] ?? worstFingerEntry[0]
    : null;
  const worstCategory = worstCategoryEntry?.[0] ?? null;
  const worstFingerMostMistyped = worstFingerEntry
    ? Object.entries(worstFingerEntry[1].mistypes).sort((a, b) => b[1] - a[1])[0]?.[0]
    : null;
  const worstFingerAvgMs = worstFingerEntry ? Math.round(worstFingerEntry[1].avgMs) : null;
  const worstCategoryAvgMs = worstCategoryEntry ? Math.round(worstCategoryEntry[1].avgMs) : null;
  const durationSec = Math.round(duration_ms / 1000);

  const systemPrompt = `You are KairoKey's AI typing coach. Your job is to give a precise, data-honest 2-3 sentence diagnostic verdict after a typing session. Never use generic praise like "great job" or "keep it up". Be specific about the numbers. Reference actual bottlenecks. Sound like a technical coach, not a cheerleader. Keep it under 80 words total. Output ONLY the verdict text — no quotes, no markdown.`;

  const userMessage = [
    `Session stats: ${wpm} WPM, ${accuracy.toFixed(1)}% accuracy, ${durationSec}s duration.`,
    worstFinger ? `Worst finger: ${worstFinger} (avg ${worstFingerAvgMs}ms, ${(worstFingerEntry![1].errorRate * 100).toFixed(0)}% error rate${worstFingerMostMistyped ? `, most-mistyped: '${worstFingerMostMistyped}'` : ""}).` : "",
    worstCategory ? `Worst category: ${worstCategory} keys (avg ${worstCategoryAvgMs}ms, ${(worstCategoryEntry![1].errorRate * 100).toFixed(0)}% error rate).` : "",
    "Write a specific 2-3 sentence coaching verdict.",
  ].filter(Boolean).join(" ");

  const aiResult = await aiChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    { maxTokens: 180, temperature: 0.6 }
  );

  const verdict = aiResult?.text ??
    ruleBasedFallback(wpm, accuracy, worstFinger, worstCategory);

  // Optionally update the session's coach_summary if session_id provided
  return NextResponse.json({ verdict, provider: aiResult?.provider ?? "fallback" });
}
