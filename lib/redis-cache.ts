/**
 * Redis caching helpers for AI-generated content.
 *
 * - Topic passages: cached 24 h (Tavily + Groq calls are expensive)
 * - Corpus passages: NOT cached — variety seed ensures every request is fresh
 */

import { redis } from "./redis";

// ── Topic corpus cache ────────────────────────────────────────────
// Key: topic:passage:<normalised-topic>
// TTL: 24 hours

const TOPIC_TTL = 60 * 60 * 24; // 24 h in seconds

type TopicCacheEntry = {
  text: string;
  sources: Array<{ title: string; url: string; snippet: string }>;
};

function topicKey(topic: string): string {
  // normalise: lowercase, trim, collapse spaces
  const norm = topic.toLowerCase().trim().replace(/\s+/g, " ");
  return `topic:passage:${norm}`;
}

export async function getTopicCache(
  topic: string
): Promise<TopicCacheEntry | null> {
  try {
    const raw = await redis.get<TopicCacheEntry>(topicKey(topic));
    return raw ?? null;
  } catch {
    return null; // Redis errors are non-fatal — fall through to AI
  }
}

export async function setTopicCache(
  topic: string,
  entry: TopicCacheEntry
): Promise<void> {
  try {
    await redis.setex(topicKey(topic), TOPIC_TTL, JSON.stringify(entry));
  } catch {
    // Non-fatal — passage still returned even if caching fails
  }
}

// ── Session dedup ────────────────────────────────────────────────
// Prevents duplicate session writes if client submits twice.
// Key: session:dedup:<userId>:<wpm>:<charCount>
// TTL: 60 s

const DEDUP_TTL = 60;

export async function isSessionDuplicate(
  userId: string,
  wpm: number,
  charCount: number
): Promise<boolean> {
  const key = `session:dedup:${userId}:${wpm}:${charCount}`;
  try {
    // NX = only set if not exists. Returns "OK" if set, null if already existed.
    const result = await redis.set(key, "1", { nx: true, ex: DEDUP_TTL });
    return result === null; // null = already existed = duplicate
  } catch {
    return false; // On Redis error, allow write
  }
}
