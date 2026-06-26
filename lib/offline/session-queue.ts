/**
 * Offline session queue using localStorage.
 * Queues completed sessions when Supabase is unreachable,
 * syncs them on reconnect.
 *
 * NOTE: This stores session stats only — NOT auth tokens.
 * Auth is always handled by httpOnly cookies (server-side).
 */

import type { SessionResult } from "@/lib/typing/keystroke-engine";
import type { TypingMode } from "@/lib/supabase/types";

const QUEUE_KEY = "kairokey_offline_queue";

interface QueuedSession {
  id: string;  // local UUID
  mode: TypingMode;
  result: SessionResult;
  topic?: string;
  queuedAt: string;
}

function getQueue(): QueuedSession[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "[]") as QueuedSession[];
  } catch {
    return [];
  }
}

function saveQueue(queue: QueuedSession[]): void {
  // Keep max 50 queued sessions
  const trimmed = queue.slice(-50);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(trimmed));
}

export function enqueueSession(
  mode: TypingMode,
  result: SessionResult,
  topic?: string
): void {
  const queue = getQueue();
  queue.push({
    id: crypto.randomUUID(),
    mode,
    result,
    topic,
    queuedAt: new Date().toISOString(),
  });
  saveQueue(queue);
}

export function getQueueLength(): number {
  return getQueue().length;
}

export async function flushQueue(): Promise<number> {
  const queue = getQueue();
  if (queue.length === 0) return 0;

  let flushed = 0;
  const remaining: QueuedSession[] = [];

  for (const session of queue) {
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: session.mode,
          wpm: session.result.wpm,
          accuracy: session.result.accuracy,
          duration_ms: session.result.durationMs,
          char_count: session.result.charCount,
          category_latency: session.result.categoryLatency,
          finger_latency: session.result.fingerLatency,
          topic: session.topic,
        }),
      });

      if (res.ok) {
        flushed++;
      } else {
        remaining.push(session);
      }
    } catch {
      // Network still down — keep in queue
      remaining.push(session);
    }
  }

  saveQueue(remaining);
  return flushed;
}

/**
 * Set up an online event listener to auto-flush the queue
 * when the browser regains connectivity.
 * Call this once in a client component (e.g., app layout).
 */
export function setupOfflineSync(): () => void {
  if (typeof window === "undefined") return () => {};

  const handleOnline = () => {
    flushQueue().catch(() => {});
  };

  window.addEventListener("online", handleOnline);
  // Also try immediately in case we're already online
  if (navigator.onLine && getQueueLength() > 0) {
    handleOnline();
  }

  return () => window.removeEventListener("online", handleOnline);
}
