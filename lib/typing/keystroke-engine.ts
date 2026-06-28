/**
 * Keystroke Diagnostic Engine — framework-agnostic TypeScript class.
 *
 * Captures every keystroke with performance.now() timestamps,
 * categorizes by character type, maps to fingers, tracks errors,
 * and computes per-category and per-finger statistics.
 *
 * Usage:
 *   const engine = new KeystrokeEngine(passageText);
 *   engine.start();
 *   engine.processKey(key); // call on each keydown
 *   const result = engine.complete();
 */

import { getFingerForKey, type FingerCode } from "@/lib/typing/finger-map";
import type { KeystrokeCategory } from "@/lib/supabase/types";

export interface KeystrokeRecord {
  char: string;                   // target character
  typed: string;                  // actually typed character
  correct: boolean;
  timestamp: number;              // performance.now() when key was pressed
  latencyMs: number;              // ms since previous keystroke (0 for first)
  finger: FingerCode;
  category: KeystrokeCategory;
}

export interface CategoryStats {
  avgMs: number;
  errorRate: number;
  count: number;
  totalLatencyMs: number;
  errorCount: number;
}

export interface FingerStats {
  avgMs: number;
  errorRate: number;
  count: number;
  totalLatencyMs: number;
  errorCount: number;
  mistypes: Record<string, number>; // target char → count of errors
}

export interface SessionResult {
  /** True cumulative gross WPM over the full session (used for DB storage) */
  wpm: number;
  accuracy: number;
  durationMs: number;
  charCount: number;
  keystrokeLog: KeystrokeRecord[];
  categoryLatency: Record<KeystrokeCategory, CategoryStats>;
  fingerLatency: Record<FingerCode, FingerStats>;
  /** Most costly characters (highest avg latency among correct keystrokes) */
  costlyChars: Array<{ char: string; avgMs: number; count: number }>;
  /** Compact replay data for ghost sessions */
  replayData: Array<{ c: string; t: number }>;
  /**
   * Per-segment WPM: the session is split into three equal time-thirds.
   * start = first third, middle = second third, end = final third.
   * These give an honest picture of how pace evolved during the session.
   */
  segmentWpm: { start: number; middle: number; end: number };
  /**
   * True overall WPM = average of (start + middle + end) WPMs.
   * Unlike the cumulative `wpm`, this correctly penalises a slow finish
   * instead of diluting it into the large early-session average.
   */
  overallWpm: number;
}

function getCategory(char: string): KeystrokeCategory {
  if (/[a-zA-Z]/.test(char)) return "letter";
  if (/[0-9]/.test(char)) return "digit";
  if (/[.,!?;:'"()\-]/.test(char)) return "punctuation";
  if (char === " " || char === "\t" || char === "\n") return "whitespace";
  return "symbol";
}

function calcWPM(charCount: number, durationMs: number): number {
  if (durationMs <= 0) return 0;
  const minutes = durationMs / 60000;
  // Standard WPM: characters / 5 / minutes
  return (charCount / 5) / minutes;
}

const INITIAL_CATEGORY_STATS = (): CategoryStats => ({
  avgMs: 0,
  errorRate: 0,
  count: 0,
  totalLatencyMs: 0,
  errorCount: 0,
});

const INITIAL_FINGER_STATS = (): FingerStats => ({
  avgMs: 0,
  errorRate: 0,
  count: 0,
  totalLatencyMs: 0,
  errorCount: 0,
  mistypes: {},
});

const ALL_CATEGORIES: KeystrokeCategory[] = [
  "letter", "digit", "punctuation", "symbol", "whitespace",
];

const ALL_FINGERS: FingerCode[] = [
  "lp", "lr", "lm", "li", "lt",
  "rt", "ri", "rm", "rr", "rp",
];

export class KeystrokeEngine {
  private passage: string;
  private position: number = 0;
  private startTime: number = 0;
  private lastKeystrokeTime: number = 0;
  private keystrokeLog: KeystrokeRecord[] = [];
  private categoryStats: Record<KeystrokeCategory, CategoryStats>;
  private fingerStats: Record<FingerCode, FingerStats>;
  private isStarted: boolean = false;
  private isCompleted: boolean = false;
  /** Accumulated correct character count (excludes retried characters) */
  private correctCharCount: number = 0;
  /**
   * Per-second bucket array (industry-standard technique used by Monkeytype, TypeRacer, etc.).
   * Index = elapsed whole seconds since session start.
   * Value = number of correct chars typed during that second.
   * Live WPM is computed as the smoothed average of recent non-zero buckets.
   */
  private wpmBuckets: number[] = [];

  constructor(passage: string) {
    this.passage = passage;
    this.categoryStats = Object.fromEntries(
      ALL_CATEGORIES.map((c) => [c, INITIAL_CATEGORY_STATS()])
    ) as Record<KeystrokeCategory, CategoryStats>;
    this.fingerStats = Object.fromEntries(
      ALL_FINGERS.map((f) => [f, INITIAL_FINGER_STATS()])
    ) as Record<FingerCode, FingerStats>;
  }

  /** Read the current passage (used by the hook to detect extension vs replacement). */
  get passageText(): string {
    return this.passage;
  }

  /**
   * Append more text to the end of the passage without resetting any state.
   * The session continues seamlessly — the user just has more to type.
   */
  extendPassage(additionalText: string): void {
    this.passage += additionalText;
    // If the engine thought it was finished at the old boundary, un-finish it.
    if (this.isCompleted && additionalText.length > 0) {
      this.isCompleted = false;
    }
  }

  start(): void {
    this.startTime = performance.now();
    this.lastKeystrokeTime = this.startTime;
    this.isStarted = true;
  }

  get currentPosition(): number {
    return this.position;
  }

  get isFinished(): boolean {
    return this.isCompleted;
  }

  /**
   * Process a single keystroke. Returns whether the key was correct.
   * Call this on keydown events for every character key.
   */
  processKey(typedChar: string): boolean {
    if (!this.isStarted || this.isCompleted) return false;
    if (this.position >= this.passage.length) return false;

    const now = performance.now();
    const latencyMs = this.lastKeystrokeTime > 0
      ? now - this.lastKeystrokeTime
      : 0;
    this.lastKeystrokeTime = now;

    const targetChar = this.passage[this.position];
    const correct = typedChar === targetChar;
    const finger = getFingerForKey(typedChar);
    const category = getCategory(targetChar);

    const record: KeystrokeRecord = {
      char: targetChar,
      typed: typedChar,
      correct,
      timestamp: now - this.startTime, // relative to session start
      latencyMs,
      finger,
      category,
    };

    this.keystrokeLog.push(record);

    // Update category stats
    const catStats = this.categoryStats[category];
    catStats.count++;
    catStats.totalLatencyMs += latencyMs;
    if (!correct) catStats.errorCount++;
    catStats.avgMs = catStats.totalLatencyMs / catStats.count;
    catStats.errorRate = catStats.errorCount / catStats.count;

    // Update finger stats
    const fingerStat = this.fingerStats[finger];
    fingerStat.count++;
    fingerStat.totalLatencyMs += latencyMs;
    if (!correct) {
      fingerStat.errorCount++;
      fingerStat.mistypes[targetChar] = (fingerStat.mistypes[targetChar] ?? 0) + 1;
    }
    fingerStat.avgMs = fingerStat.totalLatencyMs / fingerStat.count;
    fingerStat.errorRate = fingerStat.errorCount / fingerStat.count;

    if (correct) {
      this.position++;
      this.correctCharCount++;
      // Record this correct char into the appropriate per-second bucket
      const secondIdx = Math.floor((now - this.startTime) / 1000);
      this.wpmBuckets[secondIdx] = (this.wpmBuckets[secondIdx] ?? 0) + 1;
      if (this.position >= this.passage.length) {
        this.isCompleted = true;
      }
    }

    return correct;
  }

  /**
   * Process a backspace — walks back one position.
   * Backspace errors are tracked per character in fingerStats.
   */
  processBackspace(): void {
    if (!this.isStarted || this.position <= 0) return;
    this.position--;
    // Note: backspace does NOT get counted as a correct/incorrect keystroke —
    // the error is already reflected in the character that was wrong.
    // WPM penalty happens naturally through wasted time.
  }

  /**
   * Live WPM — industry-standard hybrid technique.
   *
   * All major typing sites (Monkeytype, TypeRacer, 10FastFingers, etc.) use
   * the standard formula:
   *
   *   Gross WPM = (correctChars / 5) / elapsedMinutes
   *
   * This is cumulative: as time grows and chars don't, WPM naturally decreases.
   * It NEVER shows 0 mid-session (unlike a pure rolling window which zeroes out
   * the moment you pause to read ahead).
   *
   * Additionally, the per-second bucket data is preserved so the result screen
   * can draw an accurate WPM-over-time graph.
   */
  get currentWPM(): number {
    if (!this.isStarted || this.startTime === 0) return 0;
    const elapsed = performance.now() - this.startTime;
    // Standard gross WPM: total correct chars / 5 / elapsed minutes
    return calcWPM(this.correctCharCount, elapsed);
  }

  /**
   * Get current accuracy (% of correct keystrokes out of total).
   */
  get currentAccuracy(): number {
    if (this.keystrokeLog.length === 0) return 100;
    const correct = this.keystrokeLog.filter((k) => k.correct).length;
    return (correct / this.keystrokeLog.length) * 100;
  }

  /**
   * Finalize and return the complete session result.
   */
  complete(): SessionResult {
    const endTime = performance.now();
    const durationMs = endTime - this.startTime;

    const totalKeystrokes = this.keystrokeLog.length;
    const correctKeystrokes = this.keystrokeLog.filter((k) => k.correct).length;
    const accuracy = totalKeystrokes > 0
      ? (correctKeystrokes / totalKeystrokes) * 100
      : 100;

    const wpm = calcWPM(this.correctCharCount, durationMs);

    // Compute most costly characters
    const charLatencyMap = new Map<string, { total: number; count: number }>();
    for (const ks of this.keystrokeLog) {
      if (ks.correct && ks.latencyMs > 0) {
        const existing = charLatencyMap.get(ks.char) ?? { total: 0, count: 0 };
        existing.total += ks.latencyMs;
        existing.count++;
        charLatencyMap.set(ks.char, existing);
      }
    }

    const costlyChars = Array.from(charLatencyMap.entries())
      .map(([char, { total, count }]) => ({
        char,
        avgMs: total / count,
        count,
      }))
      .filter((x) => x.count >= 2)
      .sort((a, b) => b.avgMs - a.avgMs)
      .slice(0, 10);

    // Build compact replay data
    const replayData = this.keystrokeLog
      .filter((k) => k.correct)
      .map((k) => ({ c: k.char, t: Math.round(k.timestamp) }));

    // ── Segment WPM (start / middle / end thirds) ──────────────────────────
    // Divide the per-second bucket array into three equal time-thirds.
    // Each third's WPM = (chars typed in that third / 5) / (third duration in minutes).
    // overallWpm = average of all three — correctly penalises a slow finish.
    const totalBuckets = Math.max(this.wpmBuckets.length, 1);
    const third = Math.ceil(totalBuckets / 3);
    const segDurationMs = third * 1000; // each segment is `third` seconds long

    const sumBuckets = (from: number, to: number): number => {
      let s = 0;
      for (let i = from; i < to; i++) s += this.wpmBuckets[i] ?? 0;
      return s;
    };

    const startChars  = sumBuckets(0,       third);
    const middleChars = sumBuckets(third,   third * 2);
    const endChars    = sumBuckets(third * 2, totalBuckets);
    // end segment may be shorter — use actual remaining duration
    const endDurationMs = Math.max((totalBuckets - third * 2) * 1000, 1000);

    const segmentWpm = {
      start:  Math.round(calcWPM(startChars,  segDurationMs)),
      middle: Math.round(calcWPM(middleChars, segDurationMs)),
      end:    Math.round(calcWPM(endChars,    endDurationMs)),
    };
    const overallWpm = Math.round(
      (segmentWpm.start + segmentWpm.middle + segmentWpm.end) / 3
    );

    return {
      wpm: Math.round(wpm * 100) / 100,
      accuracy: Math.round(accuracy * 100) / 100,
      durationMs: Math.round(durationMs),
      charCount: this.correctCharCount,
      keystrokeLog: this.keystrokeLog,
      categoryLatency: this.categoryStats,
      fingerLatency: this.fingerStats,
      costlyChars,
      replayData,
      segmentWpm,
      overallWpm,
    };
  }
}
