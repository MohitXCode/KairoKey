"use client";

import Link from "next/link";
import { Lock, CheckCircle2, Circle, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SubChapterDef } from "@/lib/curriculum/sub-chapters";

const LESSON_TYPE_LABEL: Record<string, string> = {
  intro:      "Intro",
  pairs:      "Pairs",
  words:      "Words",
  rhythm:     "Rhythm",
  speed:      "Speed",
  accuracy:   "Accuracy",
  assessment: "Test",
};

const LESSON_TYPE_COLOR: Record<string, string> = {
  intro:      "text-blue-500",
  pairs:      "text-indigo-500",
  words:      "text-violet-500",
  rhythm:     "text-purple-500",
  speed:      "text-orange-500",
  accuracy:   "text-red-500",
  assessment: "text-amber-500",
};

interface SubAttemptRecord {
  wpm: number;
  accuracy: number;
  cleared: boolean;
  attempted_at: string;
}

interface SubChapterGridProps {
  chapter:       number;
  subChapters:   SubChapterDef[];
  /** Unlocked sub numbers for this chapter, e.g. [1, 2, 3] */
  unlockedSubs:  number[];
  /** Attempt records keyed by sub number string, e.g. { "1": [...], "2": [] } */
  subAttempts:   Record<string, SubAttemptRecord[]>;
}

export function SubChapterGrid({
  chapter,
  subChapters,
  unlockedSubs,
  subAttempts,
}: SubChapterGridProps) {
  const completedCount = subChapters.filter(s => {
    const recs = subAttempts[String(s.sub)] ?? [];
    return recs.some(r => r.cleared);
  }).length;

  return (
    <div className="space-y-3">
      {/* Progress summary */}
      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground mb-4">
        <span className="uppercase tracking-widest">
          {completedCount} / {subChapters.length} lessons complete
        </span>
        <span className="text-primary/70">
          {completedCount === subChapters.length ? "Chapter complete ✓" : `${subChapters.length - completedCount} remaining`}
        </span>
      </div>

      {/* Sub-chapter cards */}
      <div className="grid grid-cols-1 gap-2">
        {subChapters.map((sub) => {
          const isUnlocked = unlockedSubs.includes(sub.sub);
          const attempts = subAttempts[String(sub.sub)] ?? [];
          const isCleared = attempts.some(r => r.cleared);
          const bestAttempt = attempts
            .filter(r => r.cleared)
            .sort((a, b) => b.wpm - a.wpm)[0];
          const hasAttempted = attempts.length > 0;

          return (
            <SubCard
              key={sub.sub}
              chapter={chapter}
              sub={sub}
              isUnlocked={isUnlocked}
              isCleared={isCleared}
              hasAttempted={hasAttempted}
              bestAttempt={bestAttempt}
            />
          );
        })}
      </div>
    </div>
  );
}

function SubCard({
  chapter,
  sub,
  isUnlocked,
  isCleared,
  hasAttempted,
  bestAttempt,
}: {
  chapter: number;
  sub: SubChapterDef;
  isUnlocked: boolean;
  isCleared: boolean;
  hasAttempted: boolean;
  bestAttempt?: { wpm: number; accuracy: number };
}) {
  const isAssessment = sub.lesson_type === "assessment";

  const card = (
    <div
      className={cn(
        "flex items-center gap-4 px-4 py-3 rounded-xl border transition-all",
        isCleared
          ? "border-primary/30 bg-primary/5"
          : isUnlocked
          ? "border-border/60 bg-card hover:border-border hover:bg-card/80 cursor-pointer"
          : "border-border/20 bg-card/30 opacity-50 cursor-not-allowed",
        isAssessment && isUnlocked && !isCleared && "border-amber-400/40 bg-amber-50/30"
      )}
    >
      {/* Number + Status icon */}
      <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">
        {isCleared ? (
          <CheckCircle2 size={20} className="text-primary" />
        ) : isUnlocked ? (
          <div
            className={cn(
              "w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold font-mono",
              isAssessment
                ? "border-amber-400 text-amber-600"
                : "border-border text-muted-foreground"
            )}
          >
            {sub.sub}
          </div>
        ) : (
          <Lock size={14} className="text-muted-foreground/40" />
        )}
      </div>

      {/* Title + type */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className={cn(
            "text-sm font-medium",
            isCleared ? "text-foreground" : isUnlocked ? "text-foreground" : "text-muted-foreground/50"
          )}>
            {isAssessment && <Star size={11} className="inline mr-1 text-amber-500" />}
            {sub.title}
          </p>
          <span className={cn(
            "text-[10px] font-mono uppercase",
            isUnlocked ? LESSON_TYPE_COLOR[sub.lesson_type] : "text-muted-foreground/30"
          )}>
            {LESSON_TYPE_LABEL[sub.lesson_type]}
          </span>
        </div>
        {isCleared && bestAttempt && (
          <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
            Best: {bestAttempt.wpm} WPM · {bestAttempt.accuracy}%
          </p>
        )}
        {!isCleared && hasAttempted && isUnlocked && (
          <p className="text-[11px] text-muted-foreground/60 font-mono mt-0.5">
            Keep trying…
          </p>
        )}
      </div>

      {/* Arrow / locked indicator */}
      <div className="flex-shrink-0 text-muted-foreground/40 text-xs font-mono">
        {isUnlocked && !isCleared ? "→" : ""}
      </div>
    </div>
  );

  if (!isUnlocked) return card;

  return (
    <Link href={`/path/${chapter}/${sub.sub}`} className="block">
      {card}
    </Link>
  );
}
