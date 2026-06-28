import { NextRequest, NextResponse } from "next/server";
import { getRandomQuote } from "@/lib/quotes";
import type { Quote } from "@/lib/quotes";

/**
 * GET /api/quote-corpus
 * Returns a random quote for Quote Mode.
 * Optional query param: ?category=developer|scientist|writer|philosopher|leader
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const category = url.searchParams.get("category") as Quote["category"] | null;

  const quote = getRandomQuote(category ?? undefined);

  return NextResponse.json({
    text: quote.text,
    author: quote.author,
    source: quote.source ?? null,
    category: quote.category,
  });
}
