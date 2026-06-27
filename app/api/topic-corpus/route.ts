import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { aiChat } from "@/lib/ai/provider";
import { tavilySearch } from "@/lib/search/tavily";
import { getIP } from "@/lib/rate-limit";
import { redisCheckAITopicRateLimit } from "@/lib/redis-rate-limit";
import { getTopicCache, setTopicCache } from "@/lib/redis-cache";
import { sanitizeForPrompt } from "@/lib/utils";

const requestSchema = z.object({
  topic: z.string().min(2).max(200),
});

export async function POST(request: NextRequest) {
  // Auth + Redis-backed rate limiting
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const ip = getIP(request.headers);
  const rateLimitKey = user?.id ?? ip;

  const rateLimit = await redisCheckAITopicRateLimit(rateLimitKey);
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((rateLimit.resetAt - Date.now()) / 1000)) } }
    );
  }

  // Parse input
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid topic" }, { status: 400 });
  }

  const { topic } = parsed.data;
  const safeTopic = sanitizeForPrompt(topic);

  // ── 1. Check Redis cache (global, 24h TTL) ──────────────────
  const redisHit = await getTopicCache(safeTopic);
  if (redisHit) {
    return NextResponse.json({
      text: redisHit.text,
      sources: redisHit.sources,
      source: "redis-cache",
    });
  }

  // ── 2. Check Supabase per-user cache ────────────────────────
  if (user) {
    const { data: cached } = await supabase
      .from("custom_topics")
      .select("generated_corpus, source_summary")
      .eq("user_id", user.id)
      .eq("topic_text", safeTopic)
      .single();

    if (cached) {
      return NextResponse.json({
        text: (cached as { generated_corpus: string; source_summary: import('@/lib/supabase/types').Json }).generated_corpus,
        sources: (cached as { generated_corpus: string; source_summary: import('@/lib/supabase/types').Json }).source_summary,
        source: "cache",
      });
    }
  }

  // Search Tavily for snippets
  let searchResults: Awaited<ReturnType<typeof tavilySearch>> = [];
  try {
    searchResults = await tavilySearch(safeTopic, 5);
  } catch {
    // Tavily failed — continue with AI generation without context
  }

  // Build context from search results
  const context = searchResults
    .slice(0, 3)
    .map((r, i) => `[${i + 1}] ${r.title}: ${r.content.slice(0, 300)}`)
    .join("\n\n");

  // Synthesize original passage with AI
  const systemPrompt =
    "You are a 'learn while you type' passage generator. Given research snippets on a topic, synthesize ONE ORIGINAL educational paragraph (150-250 words) that teaches something genuine and interesting. Write in clear, engaging prose. DO NOT use markdown. DO NOT copy verbatim from the sources — synthesize and paraphrase. Output ONLY the passage text.";

  const userMessage = context
    ? `Topic: ${safeTopic}\n\nResearch snippets:\n${context}\n\nWrite an original 150-250 word educational passage about this topic for someone to type and learn from.`
    : `Topic: ${safeTopic}\n\nWrite an original 150-250 word educational passage about this topic for someone to type and learn from. Be informative and accurate.`;

  const aiResult = await aiChat(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    { maxTokens: 600, temperature: 0.65 }
  );

  if (!aiResult) {
    return NextResponse.json(
      { error: "Unable to generate passage. Please try again." },
      { status: 503 }
    );
  }

  const generatedText = aiResult.text;
  const sources = searchResults.map((r) => ({
    title: r.title,
    url: r.url,
    snippet: r.content.slice(0, 200),
  }));

  // ── Persist to Redis (global cache, 24h) ────────────────────
  await setTopicCache(safeTopic, { text: generatedText, sources });

  // ── Persist to Supabase (per-user, for dashboard history) ───
  if (user) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("custom_topics").upsert({
      user_id: user.id,
      topic_text: safeTopic,
      generated_corpus: generatedText,
      source_summary: sources as unknown as import('@/lib/supabase/types').Json,
    });
  }

  return NextResponse.json({
    text: generatedText,
    sources,
    source: aiResult.provider,
  });
}
