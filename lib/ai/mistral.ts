/**
 * Mistral AI client — server-side only.
 * Used as fallback when Groq is unavailable (429, 5xx, or timeout).
 * NEVER import this on the client side.
 */

const MISTRAL_BASE_URL = "https://api.mistral.ai/v1";
const DEFAULT_MODEL = "mistral-small-latest";
const TIMEOUT_MS = 4000;

export interface MistralMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class MistralError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "MistralError";
  }
}

export async function mistralChat(
  messages: MistralMessage[],
  options: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
  } = {}
): Promise<string> {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) throw new MistralError("MISTRAL_API_KEY is not configured", 500);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${MISTRAL_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: options.model ?? DEFAULT_MODEL,
        messages,
        max_tokens: options.maxTokens ?? 512,
        temperature: options.temperature ?? 0.7,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new MistralError(
        `Mistral API error: ${response.status}`,
        response.status
      );
    }

    const data = await response.json() as {
      choices: Array<{ message: { content: string } }>;
    };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new MistralError("Empty response from Mistral", 500);
    return content.trim();
  } finally {
    clearTimeout(timeout);
  }
}
