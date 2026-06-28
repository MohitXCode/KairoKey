// ============================================================
// KairoKey — Typing Lessons Curriculum
// 12 progressive lessons from beginner to advanced
// ============================================================

export interface Lesson {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  targetKeys: string[];
  /** Minimum accuracy to count as "passed" (0-100) */
  passMark: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  description: string;
  icon: string;
  /** Estimated time in minutes */
  estimatedMinutes: number;
}

export interface CompletedLesson {
  id: string;
  wpm: number;
  accuracy: number;
  completedAt: string;
}

export const LESSONS: Lesson[] = [
  {
    id: "home-row",
    order: 1,
    title: "Home Row",
    subtitle: "The foundation of touch typing",
    targetKeys: ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";"],
    passMark: 80,
    difficulty: "beginner",
    description: "Master the home row keys — your fingers rest here. Learn to type without looking at the keyboard.",
    icon: "🏠",
    estimatedMinutes: 5,
  },
  {
    id: "top-row",
    order: 2,
    title: "Top Row",
    subtitle: "q w e r t y u i o p",
    targetKeys: ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    passMark: 78,
    difficulty: "beginner",
    description: "Reach up to type the top row while keeping your fingers anchored on the home row.",
    icon: "⬆️",
    estimatedMinutes: 5,
  },
  {
    id: "bottom-row",
    order: 3,
    title: "Bottom Row",
    subtitle: "z x c v b n m",
    targetKeys: ["z", "x", "c", "v", "b", "n", "m"],
    passMark: 78,
    difficulty: "beginner",
    description: "Reach down to the bottom row — the shortest row with the fewest keys.",
    icon: "⬇️",
    estimatedMinutes: 5,
  },
  {
    id: "full-alphabet",
    order: 4,
    title: "Full Alphabet",
    subtitle: "All 26 letters",
    targetKeys: "abcdefghijklmnopqrstuvwxyz".split(""),
    passMark: 75,
    difficulty: "beginner",
    description: "Combine all three rows — type all 26 letters with accuracy and confidence.",
    icon: "🔤",
    estimatedMinutes: 8,
  },
  {
    id: "common-words",
    order: 5,
    title: "Common Words",
    subtitle: "The 100 most frequent words",
    targetKeys: [],
    passMark: 80,
    difficulty: "beginner",
    description: "Practice the 100 most common English words. These make up 50% of all written text.",
    icon: "📝",
    estimatedMinutes: 6,
  },
  {
    id: "capital-letters",
    order: 6,
    title: "Capital Letters",
    subtitle: "Shift + letters",
    targetKeys: ["Shift"],
    passMark: 75,
    difficulty: "intermediate",
    description: "Practice using the Shift key for capital letters. Good sentence structure starts here.",
    icon: "⬆️🔤",
    estimatedMinutes: 5,
  },
  {
    id: "numbers",
    order: 7,
    title: "Number Row",
    subtitle: "0 1 2 3 4 5 6 7 8 9",
    targetKeys: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
    passMark: 75,
    difficulty: "intermediate",
    description: "Reach up to the number row. Essential for data entry and coding.",
    icon: "🔢",
    estimatedMinutes: 6,
  },
  {
    id: "punctuation",
    order: 8,
    title: "Punctuation",
    subtitle: ". , ! ? ; : ' \"",
    targetKeys: [".", ",", "!", "?", ";", ":", "'", "\""],
    passMark: 75,
    difficulty: "intermediate",
    description: "Punctuation is used in every sentence. Master commas, periods, and question marks.",
    icon: "❗",
    estimatedMinutes: 7,
  },
  {
    id: "symbols",
    order: 9,
    title: "Symbols",
    subtitle: "@ # $ % ^ & * ( ) _ -",
    targetKeys: ["@", "#", "$", "%", "^", "&", "*", "(", ")", "_", "-"],
    passMark: 70,
    difficulty: "intermediate",
    description: "Special symbols used in emails, passwords, and programming. Requires Shift + number keys.",
    icon: "⚡",
    estimatedMinutes: 8,
  },
  {
    id: "brackets",
    order: 10,
    title: "Brackets & Braces",
    subtitle: "{ } [ ] ( ) < >",
    targetKeys: ["{", "}", "[", "]", "(", ")", "<", ">"],
    passMark: 70,
    difficulty: "advanced",
    description: "Essential for developers — brackets, braces, and angle brackets used in every programming language.",
    icon: "🔧",
    estimatedMinutes: 8,
  },
  {
    id: "code-operators",
    order: 11,
    title: "Code Operators",
    subtitle: "= == === != => += -=",
    targetKeys: ["=", "!", "+", "-", "*", "/", "<", ">", "&", "|"],
    passMark: 68,
    difficulty: "advanced",
    description: "Type the operators used in every programming language — assignment, comparison, arithmetic.",
    icon: "💻",
    estimatedMinutes: 10,
  },
  {
    id: "speed-burst",
    order: 12,
    title: "Speed Burst",
    subtitle: "Maximum WPM challenge",
    targetKeys: [],
    passMark: 65,
    difficulty: "advanced",
    description: "Type as fast and accurately as possible. This final lesson measures your peak performance.",
    icon: "🚀",
    estimatedMinutes: 5,
  },
];

/** Returns the next lesson after a given lesson ID, or null if it's the last */
export function getNextLesson(lessonId: string): Lesson | null {
  const idx = LESSONS.findIndex((l) => l.id === lessonId);
  return idx >= 0 && idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null;
}

/** Check if a lesson is unlocked based on completed lessons */
export function isLessonUnlocked(lesson: Lesson, completed: CompletedLesson[]): boolean {
  if (lesson.order === 1) return true; // First lesson always unlocked
  const prevLesson = LESSONS.find((l) => l.order === lesson.order - 1);
  if (!prevLesson) return true;
  const prevCompleted = completed.find((c) => c.id === prevLesson.id);
  return !!prevCompleted && prevCompleted.accuracy >= prevLesson.passMark;
}

export const DIFFICULTY_COLORS = {
  beginner:     { text: "text-emerald-400", border: "border-emerald-500/40", bg: "bg-emerald-950/20" },
  intermediate: { text: "text-yellow-400",  border: "border-yellow-500/40",  bg: "bg-yellow-950/20" },
  advanced:     { text: "text-red-400",     border: "border-red-500/40",     bg: "bg-red-950/20" },
} as const;
