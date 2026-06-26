import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWPM(wpm: number): string {
  return Math.round(wpm).toString();
}

export function formatAccuracy(accuracy: number): string {
  return `${Math.round(accuracy)}%`;
}

export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  if (m === 0) return `${s}s`;
  return `${m}m ${s % 60}s`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Strips characters that could be used in prompt injection
 * before inserting user text into AI prompts.
 */
export function sanitizeForPrompt(text: string): string {
  return text
    .replace(/[\x00-\x1F\x7F]/g, " ") // control chars
    .replace(/```/g, "'''") // code fence escape
    .replace(/\[INST\]|\[\/INST\]|<s>|<\/s>/g, "") // Mistral instruction tokens
    .replace(/\bsystem\b/gi, (m) => m.replace("s", "ˢ")) // soft block "system"
    .trim()
    .slice(0, 2000);
}

export function generateId(): string {
  return crypto.randomUUID();
}
