/**
 * lib/curriculum/chapters.ts
 *
 * Exact 100-chapter map per §4.13.1 — do not modify structure.
 * focus_chars = literal charset for Units 1-3 (pseudo-word generation).
 * focus_chars = content rule string for Units 4+ (real-language generation).
 */

export interface ChapterDef {
  chapter:      number;
  unit:         number;
  title:        string;
  /** Literal charset (Units 1-3) or content-rule description (Units 4+). */
  focus_chars:  string;
  is_boss:      boolean;
  /** Units 1-2: true (keyboard always visible). Unit 3+: false (toggle only). */
  keyboard_visible_default: boolean;
}

export const CHAPTERS: ChapterDef[] = [
  // ── UNIT 1 — Home Row Foundations ─────────────────────────────────────
  { chapter:  1, unit: 1, title: "Left Hand Only",            focus_chars: "asdf ",              is_boss: false, keyboard_visible_default: true  },
  { chapter:  2, unit: 1, title: "Right Hand Only",           focus_chars: "jkl; ",              is_boss: false, keyboard_visible_default: true  },
  { chapter:  3, unit: 1, title: "Both Hands Alternating",    focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter:  4, unit: 1, title: "Home Row + Space Rhythm",   focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter:  5, unit: 1, title: "Pseudo-words (3-letter)",   focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter:  6, unit: 1, title: "Pseudo-words (4-5 letter)", focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter:  7, unit: 1, title: "Real Short Words",          focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter:  8, unit: 1, title: "Home Row Sentences",        focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter:  9, unit: 1, title: "Speed Micro-Drills",        focus_chars: "asdf jkl; ",         is_boss: false, keyboard_visible_default: true  },
  { chapter: 10, unit: 1, title: "UNIT 1 BOSS",               focus_chars: "asdf jkl; ",         is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 2 — Top Row Expansion ─────────────────────────────────────────
  { chapter: 11, unit: 2, title: "Top Row — Left Hand",       focus_chars: "qwert asdf ",        is_boss: false, keyboard_visible_default: true  },
  { chapter: 12, unit: 2, title: "Top Row — Right Hand",      focus_chars: "yuiop jkl; ",        is_boss: false, keyboard_visible_default: true  },
  { chapter: 13, unit: 2, title: "Top+Home — Left Hand",      focus_chars: "qwert asdf ",        is_boss: false, keyboard_visible_default: true  },
  { chapter: 14, unit: 2, title: "Top+Home — Right Hand",     focus_chars: "yuiop jkl; ",        is_boss: false, keyboard_visible_default: true  },
  { chapter: 15, unit: 2, title: "Full Top+Home Pseudo-words",focus_chars: "qwertyuiop asdf jkl; ", is_boss: false, keyboard_visible_default: true  },
  { chapter: 16, unit: 2, title: "Real Words (Top+Home)",     focus_chars: "qwertyuiop asdf jkl; ", is_boss: false, keyboard_visible_default: true  },
  { chapter: 17, unit: 2, title: "Common Short Words",        focus_chars: "qwertyuiop asdf jkl; ", is_boss: false, keyboard_visible_default: true  },
  { chapter: 18, unit: 2, title: "Mixed Sentences",           focus_chars: "qwertyuiop asdf jkl; ", is_boss: false, keyboard_visible_default: true  },
  { chapter: 19, unit: 2, title: "Speed Micro-Drills",        focus_chars: "qwertyuiop asdf jkl; ", is_boss: false, keyboard_visible_default: true  },
  { chapter: 20, unit: 2, title: "UNIT 2 BOSS",               focus_chars: "qwertyuiop asdf jkl; ", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 3 — Bottom Row & Full Alphabet ────────────────────────────────
  { chapter: 21, unit: 3, title: "Bottom Row — Left Hand",    focus_chars: "zxcvb asdf ",        is_boss: false, keyboard_visible_default: false },
  { chapter: 22, unit: 3, title: "Bottom Row — Right Hand",   focus_chars: "nm,./ jkl; ",        is_boss: false, keyboard_visible_default: false },
  { chapter: 23, unit: 3, title: "Bottom+Home Blended",       focus_chars: "zxcvb nm,./ asdf jkl; ", is_boss: false, keyboard_visible_default: false },
  { chapter: 24, unit: 3, title: "Bottom+Top Blended",        focus_chars: "zxcvbnm,./ qwertyuiop ", is_boss: false, keyboard_visible_default: false },
  { chapter: 25, unit: 3, title: "Full Alphabet Pseudo-words",focus_chars: "abcdefghijklmnopqrstuvwxyz ", is_boss: false, keyboard_visible_default: false },
  { chapter: 26, unit: 3, title: "Full Alphabet Real Words",  focus_chars: "abcdefghijklmnopqrstuvwxyz ", is_boss: false, keyboard_visible_default: false },
  { chapter: 27, unit: 3, title: "First Full Sentences",      focus_chars: "lowercase only, full alphabet", is_boss: false, keyboard_visible_default: false },
  { chapter: 28, unit: 3, title: "Mixed-Row Speed Drills",    focus_chars: "full alphabet lowercase", is_boss: false, keyboard_visible_default: false },
  { chapter: 29, unit: 3, title: "Common Letter-Pair Drills", focus_chars: "th er in qu an re he io on st", is_boss: false, keyboard_visible_default: false },
  { chapter: 30, unit: 3, title: "UNIT 3 BOSS",               focus_chars: "full lowercase alphabet passage", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 4 — Capitalization & Shift ────────────────────────────────────
  { chapter: 31, unit: 4, title: "Shift Mechanics Drills",    focus_chars: "isolated shift key drills, opposite-hand pinky rule", is_boss: false, keyboard_visible_default: false },
  { chapter: 32, unit: 4, title: "Capitalized First Words",   focus_chars: "sentences starting with capital, full alphabet", is_boss: false, keyboard_visible_default: false },
  { chapter: 33, unit: 4, title: "Proper Nouns",              focus_chars: "proper nouns, names, places, capitalize naturally", is_boss: false, keyboard_visible_default: false },
  { chapter: 34, unit: 4, title: "Acronyms",                  focus_chars: "ALL CAPS acronyms: NASA FBI USA EU WHO GDP", is_boss: false, keyboard_visible_default: false },
  { chapter: 35, unit: 4, title: "Mixed-Case Sentences",      focus_chars: "natural mixed-case prose, full punctuation", is_boss: false, keyboard_visible_default: false },
  { chapter: 36, unit: 4, title: "Title-Case Practice",       focus_chars: "Title Case Words In Headings and Titles", is_boss: false, keyboard_visible_default: false },
  { chapter: 37, unit: 4, title: "Capitalization Speed Drills",focus_chars: "rapid-fire capitalized words and acronyms", is_boss: false, keyboard_visible_default: false },
  { chapter: 38, unit: 4, title: "Real Paragraph",            focus_chars: "natural mixed-case paragraph, real prose", is_boss: false, keyboard_visible_default: false },
  { chapter: 39, unit: 4, title: "Speed Micro-Drills",        focus_chars: "fast mixed-case drills", is_boss: false, keyboard_visible_default: false },
  { chapter: 40, unit: 4, title: "UNIT 4 BOSS",               focus_chars: "full mixed-case passage, natural capitalization", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 5 — Numbers Row ───────────────────────────────────────────────
  { chapter: 41, unit: 5, title: "Numbers — Left Hand (1-5)", focus_chars: "12345", is_boss: false, keyboard_visible_default: false },
  { chapter: 42, unit: 5, title: "Numbers — Right Hand (6-0)",focus_chars: "67890", is_boss: false, keyboard_visible_default: false },
  { chapter: 43, unit: 5, title: "Numbers Blended",           focus_chars: "1234567890", is_boss: false, keyboard_visible_default: false },
  { chapter: 44, unit: 5, title: "Numbers + Letters",         focus_chars: "numbers in real text: addresses, dates, codes", is_boss: false, keyboard_visible_default: false },
  { chapter: 45, unit: 5, title: "Phone-Number Style Drills", focus_chars: "phone numbers, zip codes, PINs", is_boss: false, keyboard_visible_default: false },
  { chapter: 46, unit: 5, title: "Numbers in Sentences",      focus_chars: "numbers embedded naturally in sentences", is_boss: false, keyboard_visible_default: false },
  { chapter: 47, unit: 5, title: "Numeric Data",              focus_chars: "prices, measurements, percentages, quantities", is_boss: false, keyboard_visible_default: false },
  { chapter: 48, unit: 5, title: "Speed Drills",              focus_chars: "fast number sequences mixed with letters", is_boss: false, keyboard_visible_default: false },
  { chapter: 49, unit: 5, title: "Mixed Real-World Numeric",  focus_chars: "real-world mixed numeric text: dates, stats, amounts", is_boss: false, keyboard_visible_default: false },
  { chapter: 50, unit: 5, title: "UNIT 5 BOSS",               focus_chars: "full numeric + text passage", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 6 — Core Punctuation ──────────────────────────────────────────
  { chapter: 51, unit: 6, title: "Period Drills",             focus_chars: ". (period, sentence endings)", is_boss: false, keyboard_visible_default: false },
  { chapter: 52, unit: 6, title: "Comma Drills",              focus_chars: ", (comma usage in lists, clauses)", is_boss: false, keyboard_visible_default: false },
  { chapter: 53, unit: 6, title: "Apostrophe (Contractions)", focus_chars: "' (apostrophes: don't can't won't I'm)", is_boss: false, keyboard_visible_default: false },
  { chapter: 54, unit: 6, title: "Quotation Marks",           focus_chars: "\" \" (quoted speech and titles)", is_boss: false, keyboard_visible_default: false },
  { chapter: 55, unit: 6, title: "Exclamation & Question",    focus_chars: "! ? (exclamations and questions)", is_boss: false, keyboard_visible_default: false },
  { chapter: 56, unit: 6, title: "Blended Punctuation",       focus_chars: ". , ' \" ! ? blended naturally", is_boss: false, keyboard_visible_default: false },
  { chapter: 57, unit: 6, title: "Dialogue-Style Text",       focus_chars: "dialogue with quotes, punctuation, attribution", is_boss: false, keyboard_visible_default: false },
  { chapter: 58, unit: 6, title: "Multi-Sentence Paragraphs", focus_chars: "full punctuation in multi-sentence paragraphs", is_boss: false, keyboard_visible_default: false },
  { chapter: 59, unit: 6, title: "Speed Drills",              focus_chars: "punctuation-dense rapid drills", is_boss: false, keyboard_visible_default: false },
  { chapter: 60, unit: 6, title: "UNIT 6 BOSS",               focus_chars: "fully punctuated natural prose passage", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 7 — Symbols & Special Characters ─────────────────────────────
  { chapter: 61, unit: 7, title: "Brackets & Parens",         focus_chars: "( ) [ ] { }", is_boss: false, keyboard_visible_default: false },
  { chapter: 62, unit: 7, title: "Math & Operator Symbols",   focus_chars: "+ - * / = < > ^ %", is_boss: false, keyboard_visible_default: false },
  { chapter: 63, unit: 7, title: "Email & Web Symbols",       focus_chars: "@ # / . _ ~ &", is_boss: false, keyboard_visible_default: false },
  { chapter: 64, unit: 7, title: "Currency & Percent",        focus_chars: "$ £ € ¥ % (currency symbols)", is_boss: false, keyboard_visible_default: false },
  { chapter: 65, unit: 7, title: "Hyphens, Dashes, Underscores",focus_chars: "- -- _ (hyphen vs dash vs underscore)", is_boss: false, keyboard_visible_default: false },
  { chapter: 66, unit: 7, title: "Colon & Semicolon Usage",   focus_chars: ": ; (in natural sentence context)", is_boss: false, keyboard_visible_default: false },
  { chapter: 67, unit: 7, title: "Mixed Symbol-Dense Drills", focus_chars: "( ) [ ] { } + - * / = @ # $ % & _ : ; | \\ < >", is_boss: false, keyboard_visible_default: false },
  { chapter: 68, unit: 7, title: "Symbols in Sentences",      focus_chars: "symbols embedded naturally in technical sentences", is_boss: false, keyboard_visible_default: false },
  { chapter: 69, unit: 7, title: "Speed Drills",              focus_chars: "high-density symbol drills", is_boss: false, keyboard_visible_default: false },
  { chapter: 70, unit: 7, title: "UNIT 7 BOSS",               focus_chars: "symbol-dense realistic passage", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 8 — Coder Mode Fundamentals ──────────────────────────────────
  { chapter: 71, unit: 8, title: "Variable Naming Patterns",  focus_chars: "camelCase snake_case PascalCase SCREAMING_SNAKE", is_boss: false, keyboard_visible_default: false },
  { chapter: 72, unit: 8, title: "Common Syntax Symbols",     focus_chars: "{ } ( ) ; => : = += -> dense syntax patterns", is_boss: false, keyboard_visible_default: false },
  { chapter: 73, unit: 8, title: "Short Code Snippets",       focus_chars: "JS/Python basic function bodies", is_boss: false, keyboard_visible_default: false },
  { chapter: 74, unit: 8, title: "Terminal Commands",         focus_chars: "git npm cd ls mkdir curl grep awk commands", is_boss: false, keyboard_visible_default: false },
  { chapter: 75, unit: 8, title: "Indentation Discipline",    focus_chars: "indented code blocks, whitespace discipline", is_boss: false, keyboard_visible_default: false },
  { chapter: 76, unit: 8, title: "Real Function Bodies",      focus_chars: "multi-line function implementations", is_boss: false, keyboard_visible_default: false },
  { chapter: 77, unit: 8, title: "Regex-Dense Drills",        focus_chars: "regex patterns: /[a-z]+/ (?P<name>\\w+) ^\\d{3}", is_boss: false, keyboard_visible_default: false },
  { chapter: 78, unit: 8, title: "Multi-Line Code Blocks",    focus_chars: "multi-line realistic code with indentation", is_boss: false, keyboard_visible_default: false },
  { chapter: 79, unit: 8, title: "Speed Drills (Code)",       focus_chars: "code-weighted speed drills", is_boss: false, keyboard_visible_default: false },
  { chapter: 80, unit: 8, title: "UNIT 8 BOSS",               focus_chars: "realistic code file passage, full syntax density", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 9 — Academic & Long-Form Fluency ─────────────────────────────
  { chapter: 81, unit: 9, title: "Compound Sentences",        focus_chars: "compound and complex sentence structures", is_boss: false, keyboard_visible_default: false },
  { chapter: 82, unit: 9, title: "Semicolon-Linked Clauses",  focus_chars: "semicolons joining independent clauses", is_boss: false, keyboard_visible_default: false },
  { chapter: 83, unit: 9, title: "Citation-Style Text",       focus_chars: "Chicago/APA citation formatting, footnote cues", is_boss: false, keyboard_visible_default: false },
  { chapter: 84, unit: 9, title: "Longer Paragraphs",         focus_chars: "150+ word academic paragraphs", is_boss: false, keyboard_visible_default: false },
  { chapter: 85, unit: 9, title: "Topic-Diverse Passages",    focus_chars: "varied academic topics via topic-corpus API", is_boss: false, keyboard_visible_default: false },
  { chapter: 86, unit: 9, title: "Formal Vocabulary Drills",  focus_chars: "sophisticated formal vocabulary in context", is_boss: false, keyboard_visible_default: false },
  { chapter: 87, unit: 9, title: "Numbers + Citations",       focus_chars: "numbers and citations blended in academic prose", is_boss: false, keyboard_visible_default: false },
  { chapter: 88, unit: 9, title: "Multi-Paragraph Endurance", focus_chars: "200+ word multi-paragraph academic text", is_boss: false, keyboard_visible_default: false },
  { chapter: 89, unit: 9, title: "Speed + Accuracy Balance",  focus_chars: "accuracy-first long-form prose drills", is_boss: false, keyboard_visible_default: false },
  { chapter: 90, unit: 9, title: "UNIT 9 BOSS",               focus_chars: "full academic-style timed passage, 200+ words", is_boss: true,  keyboard_visible_default: false },

  // ── UNIT 10 — Mastery & Real-World Speed ──────────────────────────────
  { chapter: 91, unit: 10, title: "Mixed-Mode Endurance",     focus_chars: "code + academic + casual rotating content", is_boss: false, keyboard_visible_default: false },
  { chapter: 92, unit: 10, title: "Error-Recovery Drills",    focus_chars: "error-prone passages, clean correction habits", is_boss: false, keyboard_visible_default: false },
  { chapter: 93, unit: 10, title: "3-Minute Passages",        focus_chars: "sustained 3-minute full-keyboard passages", is_boss: false, keyboard_visible_default: false },
  { chapter: 94, unit: 10, title: "High-Symbol Mastery",      focus_chars: "maximum symbol density across all character classes", is_boss: false, keyboard_visible_default: false },
  { chapter: 95, unit: 10, title: "Full Keyboard Speed Test", focus_chars: "full keyboard ceiling-push passages", is_boss: false, keyboard_visible_default: false },
  { chapter: 96, unit: 10, title: "Interview-Style Timed",    focus_chars: "realistic interview-sim paragraph passage", is_boss: false, keyboard_visible_default: false },
  { chapter: 97, unit: 10, title: "Personal-Weakness Gauntlet",focus_chars: "ADAPTIVE — generated live per user from §4.3 diagnostic", is_boss: false, keyboard_visible_default: false },
  { chapter: 98, unit: 10, title: "No Hints, No Keyboard",    focus_chars: "full mixed content, no keyboard visible, no hints", is_boss: false, keyboard_visible_default: false },
  { chapter: 99, unit: 10, title: "Pre-Graduation Gauntlet",  focus_chars: "final mixed-content endurance gauntlet", is_boss: false, keyboard_visible_default: false },
  { chapter: 100, unit: 10, title: "GRADUATION BOSS",         focus_chars: "3-5 minute full mixed-content passage, Hard difficulty only", is_boss: true,  keyboard_visible_default: false },
];

/** Lookup a chapter definition by chapter number. */
export function getChapter(chapter: number): ChapterDef | undefined {
  return CHAPTERS.find(c => c.chapter === chapter);
}

/** Get all chapters for a given unit. */
export function getUnitChapters(unit: number): ChapterDef[] {
  return CHAPTERS.filter(c => c.unit === unit);
}
