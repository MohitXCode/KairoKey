/**
 * lib/curriculum/prompts.ts
 *
 * 10 parameterized unit prompt templates per §4.13.4.
 * Each template takes { chapter_number, focus_chars, difficulty, length_target }
 * and returns a { system, user } message pair ready for aiChat().
 */

import type { CurriculumDifficulty } from "./gates";

export interface PromptParams {
  chapter_number: number;
  unit:           number;
  focus_chars:    string;
  difficulty:     CurriculumDifficulty;
  /** e.g. "40-60 characters" or "80-120 words" */
  length_target:  string;
}

export interface PromptMessages {
  system: string;
  user:   string;
}

// ── Difficulty rule injected per §4.13.2 ──────────────────────────────────
const DIFFICULTY_RULES: Record<CurriculumDifficulty, string> = {
  easy:   "Use generous repetition of the target characters. Avoid rare or difficult combinations. Slow, predictable pace — this is for confidence building.",
  medium: "Use standard natural density for the target characters. Varied but not challenging combinations. Mirrors natural language frequency.",
  hard:   "Use high density of the hardest characters in this chapter. Minimal repetition. Approach real-world text irregularity. No scaffolding.",
  boss:   "Maximum challenge. No repetition safety. Every character in this unit's set must appear with natural frequency. Requires full internalization.",
};

// ── UNIT 1-3: pseudo-word generation (charset-constrained) ────────────────
// These units do NOT use real words — the AI generates pronounceable pseudo-text
// using ONLY the listed characters. This removes vocabulary-recall as a variable.

function pseudoWordPrompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a touch-typing curriculum generator. You output ONLY plain text suitable for typing practice. No markdown, no explanation, no quotation marks, no labels. Output exactly what should be typed.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty touch-typing practice`,
      `text using ONLY these characters: "${p.focus_chars}".`,
      `This is Chapter ${p.chapter_number} of a beginner curriculum (Unit ${p.unit}).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `CRITICAL: Do NOT use any character that is not in the allowed set above.`,
      `Generate pronounceable pseudo-words (not random noise). Words should be`,
      `separated by spaces. Output plain text only — no markdown, no explanation.`,
    ].join(" "),
  };
}

// ── UNIT 4: capitalization & shift ────────────────────────────────────────
function unit4Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a touch-typing curriculum generator. Output ONLY plain text for typing practice. No markdown, no explanation, no labels.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty touch-typing practice text.`,
      `Content rule: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 4 (Capitalization & Shift).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Use the opposite-hand pinky shift rule context naturally. Output plain text only.`,
    ].join(" "),
  };
}

// ── UNIT 5: numbers ───────────────────────────────────────────────────────
function unit5Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a touch-typing curriculum generator. Output ONLY plain text for typing practice. No markdown, no explanation.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty touch-typing practice text.`,
      `Content rule: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 5 (Numbers Row).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Numbers must appear naturally embedded in realistic context (not random digit strings).`,
      `Output plain text only.`,
    ].join(" "),
  };
}

// ── UNIT 6: punctuation ───────────────────────────────────────────────────
function unit6Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a touch-typing curriculum generator. Output ONLY plain text for typing practice. No markdown, no explanation.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty touch-typing practice text.`,
      `Punctuation focus: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 6 (Core Punctuation).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Punctuation must appear in grammatically correct, natural context.`,
      `Output plain text only — no markdown fences, no labels.`,
    ].join(" "),
  };
}

// ── UNIT 7: symbols ───────────────────────────────────────────────────────
function unit7Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a touch-typing curriculum generator specializing in symbol-dense text. Output ONLY plain text for typing practice. No markdown.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty touch-typing practice text`,
      `densely featuring these symbols: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 7 (Symbols & Special Characters).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Symbols should appear in realistic technical or programming-adjacent contexts,`,
      `not randomly scattered. Output plain text only.`,
    ].join(" "),
  };
}

// ── UNIT 8: coder mode — delegates to existing code corpus logic ──────────
// The actual route.ts will pass curriculum: true to /api/generate-corpus (code mode).
// This prompt is used by the seed script when calling aiChat() directly.
function unit8Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a code corpus generator for a typing practice curriculum. Output ONLY raw code or terminal commands. No markdown fences, no explanation.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty typing practice code.`,
      `Content rule: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 8 (Coder Mode Fundamentals).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Output raw code or commands only — no fences, no explanations.`,
    ].join(" "),
  };
}

// ── UNIT 9: academic — delegates to existing academic corpus logic ─────────
function unit9Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are an academic writing corpus generator for a typing practice curriculum. Output ONLY the passage text. No title, no markdown.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty academic typing practice text.`,
      `Content rule: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 9 (Academic & Long-Form Fluency).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Use sophisticated prose, varied vocabulary. Output plain text only.`,
    ].join(" "),
  };
}

// ── UNIT 10: mastery — mixed full-keyboard content ────────────────────────
function unit10Prompt(p: PromptParams): PromptMessages {
  return {
    system: "You are a mastery-level typing practice corpus generator. Output ONLY the passage text. No markdown, no explanation.",
    user: [
      `Generate ${p.length_target} of ${p.difficulty}-difficulty full-keyboard typing practice.`,
      `Content rule: ${p.focus_chars}.`,
      `Chapter ${p.chapter_number}, Unit 10 (Mastery & Real-World Speed).`,
      `Rules: ${DIFFICULTY_RULES[p.difficulty]}`,
      `Mix code, prose, numbers, symbols naturally. No artificial constraints.`,
      `Output plain text only.`,
    ].join(" "),
  };
}

// ── Public factory ─────────────────────────────────────────────────────────
export function buildPrompt(p: PromptParams): PromptMessages {
  switch (p.unit) {
    case 1:
    case 2:
    case 3:  return pseudoWordPrompt(p);
    case 4:  return unit4Prompt(p);
    case 5:  return unit5Prompt(p);
    case 6:  return unit6Prompt(p);
    case 7:  return unit7Prompt(p);
    case 8:  return unit8Prompt(p);
    case 9:  return unit9Prompt(p);
    case 10: return unit10Prompt(p);
    default: return unit10Prompt(p);
  }
}

// ── Length targets per difficulty and unit ────────────────────────────────
export function lengthTarget(unit: number, difficulty: CurriculumDifficulty): string {
  // Early units: short char counts (Units 1-3 are charset-constrained pseudo-words)
  if (unit <= 3) {
    const map = { easy: "50-80 characters", medium: "100-150 characters", hard: "180-250 characters", boss: "300-400 characters" };
    return map[difficulty];
  }
  // Units 4-6: word-count targets
  if (unit <= 6) {
    const map = { easy: "20-35 words", medium: "40-70 words", hard: "80-120 words", boss: "150-200 words" };
    return map[difficulty];
  }
  // Units 7-10: longer passages
  const map = { easy: "30-50 words", medium: "60-100 words", hard: "120-180 words", boss: "200-300 words" };
  return map[difficulty];
}
