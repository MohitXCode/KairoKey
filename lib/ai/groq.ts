/**
 * Groq AI client — server-side only.
 * Uses the Groq REST API directly (no SDK dependency to keep bundle lean).
 * NEVER import this on the client side.
 */

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";
const TIMEOUT_MS = 4000;

export interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GroqResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class GroqError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "GroqError";
  }
}

export async function groqChat(
  messages: GroqMessage[],
  options: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
  } = {}
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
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
      throw new GroqError(
        `Groq API error: ${response.status}`,
        response.status
      );
    }

    const data = (await response.json()) as GroqResponse;
    const content = data.choices[0]?.message?.content;
    if (!content) throw new GroqError("Empty response from Groq", 500);
    return content.trim();
  } finally {
    clearTimeout(timeout);
  }
}
