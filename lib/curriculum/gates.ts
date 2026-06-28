/**
 * lib/curriculum/gates.ts
 *
 * Exact WPM and accuracy gates per §4.13.3.
 * Hardcoded lookup — never derive these at runtime.
 */

export type CurriculumDifficulty = "easy" | "medium" | "hard" | "boss";

/** WPM gates begin at Unit 5. Units 1-4 have no WPM gate (null). */
export const WPM_GATES: Record<number, number | null> = {
  1:  null,
  2:  null,
  3:  null,
  4:  null,
  5:  20,
  6:  25,
  7:  28,  // Symbols — rises slower
  8:  32,
  9:  35,
  10: 40,
};

/** Minimum accuracy required to count an attempt as a pass. */
export const ACCURACY_GATES: Record<CurriculumDifficulty, number> = {
  easy:   90,
  medium: 92,
  hard:   95,
  boss:   95,
};

/**
 * Non-boss chapter clearance: 1 pass at Medium+ required to unlock next.
 * Easy alone NEVER unlocks progression.
 */
export const CONSECUTIVE_PASSES_REQUIRED = 1;

/** Boss chapter: fails this many times → trigger adaptive remediation drill. */
export const BOSS_REMEDIATION_THRESHOLD = 3;

/** Chapter numbers that are unit bosses. */
export const BOSS_CHAPTERS = new Set([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);

/** Returns the unit number (1-10) for a given chapter number (1-100). */
export function unitForChapter(chapter: number): number {
  return Math.ceil(chapter / 10);
}

/** Returns the WPM gate for a given chapter's unit (null = no gate). */
export function wpmGateForChapter(chapter: number): number | null {
  return WPM_GATES[unitForChapter(chapter)] ?? null;
}

/** Whether the on-screen keyboard should be visible by default for this chapter. */
export function defaultKeyboardVisible(chapter: number): boolean {
  const unit = unitForChapter(chapter);
  return unit <= 2;
}

/**
 * Whether keyboard_fallback_used: true blocks boss clearance for this chapter.
 * Unit 3 onward: bosses require keyboard to be hidden.
 */
export function bossRequiresKeyboardHidden(chapter: number): boolean {
  return BOSS_CHAPTERS.has(chapter) && unitForChapter(chapter) >= 3;
}
