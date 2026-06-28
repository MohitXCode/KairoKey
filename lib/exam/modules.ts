/**
 * lib/exam/modules.ts
 * 4-module proctored exam configuration.
 * Each module is 15 minutes, covering a tier of curriculum difficulty.
 */

export interface ExamModuleDef {
  index:        number;   // 0-3
  title:        string;
  subtitle:     string;
  description:  string;
  /** Natural-language focus passed to AI content generator */
  focus:        string;
  duration_ms:  number;
  wpm_gate:     number;
  accuracy_gate: number;
  unit_range:   string;
  /** Approximate word count per passage */
  passage_words: number;
}

export const EXAM_MODULES: ExamModuleDef[] = [
  {
    index:        0,
    title:        "Module 1",
    subtitle:     "Home Row Mastery",
    description:  "Sustained accuracy on home and top row characters at speed.",
    focus:
      "home row (a s d f j k l ;) and top row (q w e r t y u i o p) characters only. " +
      "Generate 5–8 word natural-sounding pseudo-words and short real English words. " +
      "Avoid bottom row (z x c v b n m) and numbers entirely.",
    duration_ms:  15 * 60 * 1000,
    wpm_gate:     40,
    accuracy_gate: 92,
    unit_range:   "Units 1–2",
    passage_words: 120,
  },
  {
    index:        1,
    title:        "Module 2",
    subtitle:     "Full Keyboard Fluency",
    description:  "All 26 letters, numbers 1–9, and capitalisation under time pressure.",
    focus:
      "full English prose using all 26 letters, digits 1–9, and proper capitalisation (shift). " +
      "Include statistics, dates, proper nouns. Real sentences from journalism or business writing. " +
      "No symbols beyond basic comma, period, apostrophe.",
    duration_ms:  15 * 60 * 1000,
    wpm_gate:     50,
    accuracy_gate: 92,
    unit_range:   "Units 3–5",
    passage_words: 150,
  },
  {
    index:        2,
    title:        "Module 3",
    subtitle:     "Professional Precision",
    description:  "Technical and punctuation-heavy writing with full symbol set.",
    focus:
      "professional technical writing with heavy use of punctuation: commas, semicolons, colons, " +
      "em-dashes, parentheses, quotation marks, and symbols like @, #, %, &, *, _, +=. " +
      "Include code-style variable names, email addresses, URLs, and technical specifications. " +
      "This is professional documentation — not code, but text about code and systems.",
    duration_ms:  15 * 60 * 1000,
    wpm_gate:     55,
    accuracy_gate: 90,
    unit_range:   "Units 6–8",
    passage_words: 180,
  },
  {
    index:        3,
    title:        "Module 4",
    subtitle:     "Master Challenge",
    description:  "Academic prose and real-world mixed content at maximum cognitive load.",
    focus:
      "advanced academic writing: complex vocabulary, long subordinate clauses, citations in-text " +
      "(Author, 2024), and discipline-spanning topics (economics, biology, computer science, philosophy). " +
      "Mix technical terms with sophisticated prose. Sentences should be long and varied. " +
      "This is the hardest module — it should feel like typing from a research paper.",
    duration_ms:  15 * 60 * 1000,
    wpm_gate:     60,
    accuracy_gate: 90,
    unit_range:   "Units 9–10",
    passage_words: 200,
  },
];

export const TOTAL_EXAM_DURATION_MS = EXAM_MODULES.reduce((s, m) => s + m.duration_ms, 0);
export const MAX_EXAM_ATTEMPTS = 3;
export const MAX_WARNINGS = 3;

/** Min hours between attempt 1→2 and 2→3 (attempt 3 has no cooldown after attempt 2). */
export const ATTEMPT_COOLDOWN_HOURS = 24;
