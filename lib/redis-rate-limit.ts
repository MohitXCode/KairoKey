/**
 * Redis-backed rate limiting using @upstash/ratelimit.
 * Replaces the in-memory store — works across multiple serverless instances
 * and persists across server restarts.
 *
 * Policies (sliding window):
 *   auth          → 5  req / 15 min  per IP
 *   signup-ip     → 3  req / 60 min  per IP
 *   signup-email  → 2  req / 24 hr   per email
 *   ai-generate   → 30 req / 60 min  per user/IP
 *   ai-topic      → 20 req / 60 min  per user/IP
 *   pwreset       → 1  req / 60 min  per email
 */

import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

// ── Limiters ─────────────────────────────────────────────────────

const authLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "rl:auth",
  analytics: true,
});

const signupIPLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, "60 m"),
  prefix: "rl:signup:ip",
  analytics: true,
});

const signupEmailLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(2, "24 h"),
  prefix: "rl:signup:email",
  analytics: true,
});

const aiGenerateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "60 m"),
  prefix: "rl:ai:generate",
  analytics: true,
});

const aiTopicLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "60 m"),
  prefix: "rl:ai:topic",
  analytics: true,
});

const pwresetLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(1, "60 m"),
  prefix: "rl:pwreset",
  analytics: true,
});

// ── Response type ─────────────────────────────────────────────────

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number; // Unix ms
}

function toResult(
  r: Awaited<ReturnType<typeof authLimiter.limit>>
): RateLimitResult {
  return {
    success: r.success,
    remaining: r.remaining,
    resetAt: r.reset, // Upstash returns ms epoch
  };
}

// ── Public helpers ────────────────────────────────────────────────

export async function redisCheckAuthRateLimit(ip: string): Promise<RateLimitResult> {
  return toResult(await authLimiter.limit(ip));
}

export async function redisCheckSignupIPRateLimit(ip: string): Promise<RateLimitResult> {
  return toResult(await signupIPLimiter.limit(ip));
}

export async function redisCheckSignupEmailRateLimit(email: string): Promise<RateLimitResult> {
  return toResult(await signupEmailLimiter.limit(email.toLowerCase()));
}

export async function redisCheckAIGenerateRateLimit(key: string): Promise<RateLimitResult> {
  return toResult(await aiGenerateLimiter.limit(key));
}

export async function redisCheckAITopicRateLimit(key: string): Promise<RateLimitResult> {
  return toResult(await aiTopicLimiter.limit(key));
}

export async function redisCheckPwresetRateLimit(email: string): Promise<RateLimitResult> {
  return toResult(await pwresetLimiter.limit(email.toLowerCase()));
}

/** Extract real IP from request headers (Vercel / Cloudflare) */
export function getIP(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}
