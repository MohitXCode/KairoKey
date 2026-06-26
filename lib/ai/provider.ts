/**
 * AI provider with automatic Groq → Mistral fallback.
 * Server-side only. Use this in all API routes instead of
 * calling groqChat/mistralChat directly.
 */

import { groqChat, GroqError, type GroqMessage } from "@/lib/ai/groq";
import { mistralChat, MistralError } from "@/lib/ai/mistral";

export type AIMessage = GroqMessage;

/**
 * Calls Groq first. If Groq fails with 429, 5xx, timeout, or any error,
 * automatically retries with Mistral. Falls back to null if both fail.
 */
export async function aiChat(
  messages: AIMessage[],
  options: {
    maxTokens?: number;
    temperature?: number;
  } = {}
): Promise<{ text: string; provider: "groq" | "mistral" } | null> {
  // Try Groq first
  try {
    const text = await groqChat(messages, options);
    return { text, provider: "groq" };
  } catch (groqErr) {
    const isRetriable =
      groqErr instanceof GroqError
        ? groqErr.status === 429 || groqErr.status >= 500
        : true; // Timeout or network error — always retry

    if (!isRetriable) return null;

    // Groq failed — try Mistral
    try {
      const text = await mistralChat(messages, options);
      return { text, provider: "mistral" };
    } catch {
      return null;
    }
  }
}
