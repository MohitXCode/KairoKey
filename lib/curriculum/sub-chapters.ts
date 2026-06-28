/**
 * lib/curriculum/sub-chapters.ts
 *
 * Defines 10 sub-chapters for each of the 90 non-boss chapters.
 * Boss chapters (10, 20, 30…100) keep their existing single-attempt format.
 *
 * Each sub-chapter has a lesson_type that governs content generation:
 *   intro      → single/two keys, very short (20–40 chars)
 *   pairs      → two/three-key combos (40–60 chars)
 *   words      → pseudo-words or real words (60–90 chars)
 *   rhythm     → timing-focused same-length words (50–70 chars)
 *   speed      → burst drilling (60–80 chars)
 *   accuracy   → high-density of harder combos (80–100 chars)
 *   assessment → full chapter charset, full length (100–150 chars)
 */

import { CHAPTERS } from "./chapters";
import { BOSS_CHAPTERS } from "./gates";

export type LessonType =
  | "intro"
  | "pairs"
  | "words"
  | "rhythm"
  | "speed"
  | "accuracy"
  | "assessment";

export interface SubChapterDef {
  chapter:      number;
  sub:          number;   // 1–10
  title:        string;
  lesson_type:  LessonType;
  /** Chars or content rule passed to AI; may be a subset of parent focus_chars. */
  focus_chars:  string;
  /** Approximate char count hint for the AI prompt. */
  char_target:  string;
}

// ── Template titles & lesson types (same for every chapter) ─────────────────
// Titles are combined with the parent chapter title in the UI.
const SUB_TEMPLATES: Array<{
  sub: number;
  lesson_type: LessonType;
  title: string;
  char_target: string;
}> = [
  { sub: 1,  lesson_type: "intro",      title: "First Keys",       char_target: "20-35 characters"  },
  { sub: 2,  lesson_type: "intro",      title: "Key Positions",    char_target: "30-45 characters"  },
  { sub: 3,  lesson_type: "pairs",      title: "Key Pairs",        char_target: "40-60 characters"  },
  { sub: 4,  lesson_type: "pairs",      title: "Triplets",         char_target: "50-70 characters"  },
  { sub: 5,  lesson_type: "words",      title: "Short Patterns",   char_target: "60-80 characters"  },
  { sub: 6,  lesson_type: "words",      title: "Word Building",    char_target: "70-90 characters"  },
  { sub: 7,  lesson_type: "rhythm",     title: "Rhythm Drill",     char_target: "60-80 characters"  },
  { sub: 8,  lesson_type: "speed",      title: "Speed Burst",      char_target: "70-90 characters"  },
  { sub: 9,  lesson_type: "accuracy",   title: "Accuracy Focus",   char_target: "80-110 characters" },
  { sub: 10, lesson_type: "assessment", title: "Chapter Test",     char_target: "100-140 characters"},
];

/**
 * Splits a focus_chars string into individual unique characters (excluding space).
 * e.g. "asdf " → ["a","s","d","f"]
 */
function uniqueChars(focusChars: string): string[] {
  return [...new Set(focusChars.split("").filter(c => c !== " "))];
}

/**
 * Builds the focus_chars for a given sub within a chapter.
 * Subs 1-2 use ~half the chars, subs 3-4 use ~¾, subs 5-10 use all.
 * If the chapter has ≤ 2 unique chars, all subs use all chars.
 */
function subFocusChars(parentFocusChars: string, sub: number): string {
  const chars = uniqueChars(parentFocusChars);
  if (chars.length <= 2) return parentFocusChars;

  let slice: string[];
  if (sub <= 2)      slice = chars.slice(0, Math.max(2, Math.ceil(chars.length * 0.4)));
  else if (sub <= 4) slice = chars.slice(0, Math.max(3, Math.ceil(chars.length * 0.7)));
  else               slice = chars;

  return slice.join("") + " ";
}

// ── Build the full sub-chapter map at module load time ───────────────────────

const _cache: Record<number, SubChapterDef[]> = {};

function buildSubChapters(chapter: number): SubChapterDef[] {
  if (_cache[chapter]) return _cache[chapter];

  const def = CHAPTERS.find(c => c.chapter === chapter);
  if (!def || BOSS_CHAPTERS.has(chapter)) return [];

  const subs = SUB_TEMPLATES.map(t => ({
    chapter,
    sub:         t.sub,
    title:       t.title,
    lesson_type: t.lesson_type,
    focus_chars: subFocusChars(def.focus_chars, t.sub),
    char_target: t.char_target,
  }));

  _cache[chapter] = subs;
  return subs;
}

/** Returns the 10 sub-chapters for a given chapter, or [] for boss chapters. */
export function getSubChapters(chapter: number): SubChapterDef[] {
  return buildSubChapters(chapter);
}

/** Returns a single sub-chapter def, or null if not found. */
export function getSubChapter(chapter: number, sub: number): SubChapterDef | null {
  return getSubChapters(chapter).find(s => s.sub === sub) ?? null;
}

/** All non-boss chapters that have sub-chapters. */
export const SUB_CHAPTER_CHAPTERS = CHAPTERS
  .filter(c => !c.is_boss)
  .map(c => c.chapter);
