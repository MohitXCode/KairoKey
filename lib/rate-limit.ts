/**
 * In-memory sliding window rate limiter.
 * Interface-compatible with @upstash/ratelimit for easy swap.
 *
 * For production with multiple instances, replace with:
 * import { Ratelimit } from "@upstash/ratelimit";
 * import { Redis } from "@upstash/redis";
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

// In-memory store — cleared on server restart
// Not suitable for multi-instance production; use Upstash Redis for that
const store = new Map<string, RateLimitEntry>();

// Cleanup stale entries every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt < now) {
        store.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

interface RateLimitConfig {
  /** Unique identifier (e.g., `auth:${ip}`) */
  key: string;
  /** Maximum number of requests in the window */
  limit: number;
  /** Window duration in seconds */
  windowSeconds: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

export function checkRateLimit({
  key,
  limit,
  windowSeconds,
}: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    // New window
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (entry.count >= limit) {
    return { success: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return {
    success: true,
    remaining: limit - entry.count,
    resetAt: entry.resetAt,
  };
}

/**
 * Convenience wrappers for specific rate limit policies.
 */

/** 5 attempts per IP per 15 minutes — auth routes (login + shared) */
export function checkAuthRateLimit(ip: string): RateLimitResult {
  return checkRateLimit({
    key: `auth:${ip}`,
    limit: 5,
    windowSeconds: 15 * 60,
  });
}

/** 3 attempts per IP per hour — signup only (stricter) */
export function checkSignupIPRateLimit(ip: string): RateLimitResult {
  return checkRateLimit({
    key: `signup:ip:${ip}`,
    limit: 3,
    windowSeconds: 60 * 60,
  });
}

/** 2 signup attempts per email per 24 hours — stops multi-IP same-email abuse */
export function checkSignupEmailRateLimit(email: string): RateLimitResult {
  return checkRateLimit({
    key: `signup:email:${email.toLowerCase()}`,
    limit: 2,
    windowSeconds: 24 * 60 * 60,
  });
}

/** 20 requests per user per hour — AI generation routes */
export function checkAIRateLimit(userId: string, route: string): RateLimitResult {
  return checkRateLimit({
    key: `ai:${route}:${userId}`,
    limit: 20,
    windowSeconds: 60 * 60,
  });
}

/** 1 password reset email per address per hour — prevents spamming victim's inbox */
export function checkPasswordResetEmailRateLimit(email: string): RateLimitResult {
  return checkRateLimit({
    key: `pwreset:email:${email.toLowerCase()}`,
    limit: 1,
    windowSeconds: 60 * 60,
  });
}

/** Extract IP from request headers (supports Vercel/Cloudflare forwarding) */
export function getIP(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}
