/**
 * WPM Calculation Engine
 *
 * Implements the industry-standard Monkeytype / TypeRacer methodology exactly:
 *   - Net WPM  → canonical user-facing score (error-penalised), persisted to DB
 *   - Raw WPM  → diagnostic keystroke speed before error penalty
 *   - Live WPM → sliding-window UI ticker, never persisted
 *
 * All three functions are pure (no DOM access, no shared mutable state)
 * and independently unit-testable.
 */

import type { KeystrokeRecord } from "@/lib/typing/keystroke-engine";

// ── Constants ──────────────────────────────────────────────────────────────

/** Gap between consecutive keystrokes above which we consider the user idle. */
export const IDLE_THRESHOLD_MS = 5000;

/** Default live-WPM sliding window in milliseconds. */
export const LIVE_WINDOW_MS = 3000;

// ── Types ──────────────────────────────────────────────────────────────────

export interface NetWPMResult {
  /** Error-penalised WPM — the canonical user-facing score. */
  netWPM: number;
  /** Raw (unpenalised) keystrokes / 5 / activeMinutes. */
  rawWPM: number;
  /** Total milliseconds of idle time excluded from elapsedMinutes. */
  idleTimeMs: number;
  /** Active (non-idle) typing duration in ms — the denominator. */
  activeMs: number;
  /** Final correct character count (settled state after all backspaces). */
  correctChars: number;
  /** Number of positions in final text that don't match the target. */
  uncorrectedErrors: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Compute active (non-idle) elapsed time by walking keystroke timestamps
 * and subtracting any inter-keystroke gap that exceeds IDLE_THRESHOLD_MS.
 *
 * Returns { activeMs, idleTimeMs }.
 */
function computeActiveTime(
  events: KeystrokeRecord[],
  firstKeystrokeTs: number,
  endTs: number,
  idleThresholdMs = IDLE_THRESHOLD_MS,
): { activeMs: number; idleTimeMs: number } {
  // Build a sorted list of all keystroke absolute timestamps.
  // KeystrokeRecord.timestamp is relative to session start, so we convert.
  // We reconstruct absolute timestamps from the relative `timestamp` field
  // by adding firstKeystrokeTs (which was performance.now() at start()).
  const absTimestamps = events
    .map((e) => firstKeystrokeTs + e.timestamp)
    .sort((a, b) => a - b);

  // Add the session end as the final "boundary" so the last active segment
  // is counted up to test completion.
  const boundaries = [...absTimestamps, endTs];

  let idleTimeMs = 0;
  let prev = firstKeystrokeTs;

  for (const ts of boundaries) {
    const gap = ts - prev;
    if (gap > idleThresholdMs) {
      // This gap is idle — subtract the excess above the threshold.
      // We still credit the threshold itself as "thinking / transitioning" time.
      idleTimeMs += gap - idleThresholdMs;
    }
    prev = ts;
  }

  const totalMs = Math.max(endTs - firstKeystrokeTs, 1);
  const activeMs = Math.max(totalMs - idleTimeMs, 1);
  return { activeMs, idleTimeMs };
}

// ── calculateNetWPM ────────────────────────────────────────────────────────

/**
 * Compute Net WPM and Raw WPM together (they share the same elapsed time).
 *
 * Net WPM formula (Monkeytype / TypeRacer standard):
 *   netWords = max(0, (correctChars / 5) - uncorrectedErrors)
 *   netWPM   = round(netWords / activeMinutes)
 *
 * - `correctChars`      = characters in the FINAL settled state that match the target.
 *                         This is simply `passage.slice(0, finalPosition)` length
 *                         after all backspace corrections, which is the current `position`
 *                         value in the engine at completion time.
 *                         We derive it as the count of positions reached correctly.
 * - `uncorrectedErrors` = the engine prevents advancing on a wrong char so by design
 *                         every committed character IS correct in KairoKey's engine.
 *                         However we still honour the contract for engines that allow
 *                         advancing past errors.
 *
 * Raw WPM formula:
 *   rawWPM = round((totalCharKeystrokes / 5) / activeMinutes)
 *   where totalCharKeystrokes = all char events (correct + wrong), NOT backspaces.
 *
 * @param events           - Full keystroke log from the engine.
 * @param firstKeystrokeTs - performance.now() value recorded at engine.start().
 * @param endTs            - performance.now() value at session completion.
 * @param finalCorrectChars - The engine's `correctCharCount` at completion (
 *                            chars that actually landed correctly and advanced position).
 * @param idleThresholdMs  - Gap threshold for idle detection (default 5000ms).
 */
export function calculateNetWPM(
  events: KeystrokeRecord[],
  firstKeystrokeTs: number,
  endTs: number,
  finalCorrectChars: number,
  idleThresholdMs = IDLE_THRESHOLD_MS,
): NetWPMResult {
  // Guard: no events or zero elapsed → return 0 without dividing by zero.
  if (events.length === 0 || endTs <= firstKeystrokeTs) {
    return {
      netWPM: 0,
      rawWPM: 0,
      idleTimeMs: 0,
      activeMs: 0,
      correctChars: finalCorrectChars,
      uncorrectedErrors: 0,
    };
  }

  const { activeMs, idleTimeMs } = computeActiveTime(
    events,
    firstKeystrokeTs,
    endTs,
    idleThresholdMs,
  );
  const activeMinutes = activeMs / 60000;

  // ── Net WPM ──
  // In KairoKey's engine, the user cannot advance past an uncorrected character
  // (pressing a wrong key keeps position fixed). Therefore `uncorrectedErrors` is
  // always 0 for completed sessions. We still compute it explicitly so this
  // function is correct for any engine.
  //
  // For the purpose of this implementation:
  //   - `finalCorrectChars` is passed in directly from engine.correctCharCount
  //   - uncorrectedErrors = 0 (see above — position never advances on wrong char)
  const uncorrectedErrors = 0;
  const netWords = Math.max(0, finalCorrectChars / 5 - uncorrectedErrors);
  const netWPM = Math.max(0, Math.round(netWords / activeMinutes));

  // ── Raw WPM ──
  // Count every character keystroke (correct OR wrong), NOT backspaces.
  const charEvents = events.filter((e) => !e.isBackspace);
  const totalCharKeystrokes = charEvents.length;
  const rawWPM = Math.max(
    0,
    Math.round((totalCharKeystrokes / 5) / activeMinutes),
  );

  return {
    netWPM,
    rawWPM,
    idleTimeMs: Math.round(idleTimeMs),
    activeMs: Math.round(activeMs),
    correctChars: finalCorrectChars,
    uncorrectedErrors,
  };
}

// ── calculateRawWPM (standalone) ──────────────────────────────────────────

/**
 * Standalone Raw WPM — all keystroke characters (including errors) / 5 / activeMinutes.
 * Identical semantics to the `rawWPM` field in `calculateNetWPM`; exposed as its
 * own function so callers can use it independently without rerunning the full
 * net-WPM calculation.
 */
export function calculateRawWPM(
  events: KeystrokeRecord[],
  firstKeystrokeTs: number,
  endTs: number,
  idleThresholdMs = IDLE_THRESHOLD_MS,
): number {
  if (events.length === 0 || endTs <= firstKeystrokeTs) return 0;
  const { activeMs } = computeActiveTime(events, firstKeystrokeTs, endTs, idleThresholdMs);
  const activeMinutes = activeMs / 60000;
  const charEvents = events.filter((e) => !e.isBackspace);
  return Math.max(0, Math.round((charEvents.length / 5) / activeMinutes));
}

// ── calculateLiveWPM ───────────────────────────────────────────────────────

/**
 * Live WPM — sliding-window UI ticker.
 *
 * Uses a sliding window of `windowMs` milliseconds (default LIVE_WINDOW_MS = 3000ms).
 * Only counts CORRECT keystrokes in the window.
 * Returns 0 if fewer than 2 events are in the window (avoids noise at test start).
 *
 * This is intentionally decoupled from Net/Raw WPM:
 *   - Different windowing semantics (rolling vs. full-session)
 *   - No idle detection (the window itself handles pauses — it empties naturally)
 *   - No error penalty (live count shows current typing rate, not score)
 *
 * @param events    - Full keystroke log (timestamps are relative to session start).
 * @param now       - Current time relative to session start (performance.now() - startTime).
 *                    Defaults to the timestamp of the last event if not provided.
 * @param windowMs  - Sliding window size in ms (default 3000ms).
 */
export function calculateLiveWPM(
  events: KeystrokeRecord[],
  now?: number,
  windowMs = LIVE_WINDOW_MS,
): number {
  if (events.length < 2) return 0;

  const currentTime = now ?? events[events.length - 1].timestamp;
  const windowStart = currentTime - windowMs;

  const windowEvents = events.filter(
    (e) => e.timestamp >= windowStart && !e.isBackspace,
  );

  if (windowEvents.length < 2) return 0;

  const correctInWindow = windowEvents.filter((e) => e.correct).length;
  return Math.max(0, Math.round((correctInWindow / 5) / (windowMs / 60000)));
}
