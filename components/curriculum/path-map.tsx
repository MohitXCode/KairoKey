"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Crown, Lock, CheckCircle2, CircleDot } from "lucide-react";
import { CHAPTERS, type ChapterDef } from "@/lib/curriculum/chapters";
import { BOSS_CHAPTERS, unitForChapter } from "@/lib/curriculum/gates";

const UNIT_NAMES: Record<number, string> = {
  1:  "Home Row Foundations",
  2:  "Top Row Expansion",
  3:  "Bottom Row & Full Alphabet",
  4:  "Capitalization & Shift",
  5:  "Numbers Row",
  6:  "Core Punctuation",
  7:  "Symbols & Special Characters",
  8:  "Coder Mode Fundamentals",
  9:  "Academic & Long-Form Fluency",
  10: "Mastery & Real-World Speed",
};

interface PathMapProps {
  unlockedChapters: number[];
  currentChapter:   number;
  graduatedAt:      string | null;
}

export function PathMap({ unlockedChapters, currentChapter, graduatedAt }: PathMapProps) {
  const unlockedSet = new Set(unlockedChapters);

  function chapterStatus(ch: ChapterDef): "cleared" | "current" | "locked" {
    if (ch.chapter < currentChapter && unlockedSet.has(ch.chapter + 1)) return "cleared";
    if (ch.chapter === currentChapter) return "current";
    return "locked";
  }

  return (
    <div className="space-y-8">
      {graduatedAt && (
        <div className="text-center py-6 border border-primary/30 rounded-2xl bg-primary/5">
          <p className="text-2xl font-bold text-primary mb-1">🎓 Graduated!</p>
          <p className="text-sm text-muted-foreground font-mono">
            Completed {new Date(graduatedAt).toLocaleDateString()}
          </p>
        </div>
      )}

      {Array.from({ length: 10 }, (_, i) => i + 1).map(unit => {
        const unitChapters = CHAPTERS.filter(c => c.unit === unit);
        const allCleared   = unitChapters.every(c => chapterStatus(c) === "cleared");
        const anyActive    = unitChapters.some(c => chapterStatus(c) !== "locked");

        return (
          <div key={unit} className={cn(
            "rounded-2xl border p-6 transition-colors",
            allCleared ? "border-primary/30 bg-primary/5" :
            anyActive  ? "border-border bg-card/50" :
                         "border-border/40 opacity-50"
          )}>
            {/* Unit header */}
            <div className="flex items-center gap-3 mb-5">
              <span className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border",
                allCleared ? "bg-primary text-primary-foreground border-primary" :
                anyActive  ? "bg-card border-primary text-primary" :
                             "bg-muted border-border text-muted-foreground"
              )}>
                {unit}
              </span>
              <div>
                <p className="font-semibold text-sm">{UNIT_NAMES[unit]}</p>
                <p className="text-xs text-muted-foreground font-mono">
                  Unit {unit} · Chapters {(unit - 1) * 10 + 1}–{unit * 10}
                </p>
              </div>
              {allCleared && <CheckCircle2 size={16} className="ml-auto text-primary" />}
            </div>

            {/* Chapter steps */}
            <div className="flex flex-wrap gap-2">
              {unitChapters.map(ch => {
                const status  = chapterStatus(ch);
                const isBoss  = BOSS_CHAPTERS.has(ch.chapter);
                const href    = status !== "locked" ? `/path/${ch.chapter}` : undefined;

                const base = "relative flex flex-col items-center gap-1 transition-all duration-150";
                const btn  = cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-xs font-mono font-bold border-2 transition-all",
                  isBoss && "rounded-lg", // hexagon-ish for boss
                  status === "cleared" && "bg-primary/20 border-primary text-primary",
                  status === "current" && "bg-primary/10 border-primary text-primary animate-pulse shadow-[0_0_12px_var(--primary)]",
                  status === "locked"  && "bg-muted/40 border-border/40 text-muted-foreground/40 cursor-not-allowed",
                  href && "hover:scale-110 hover:shadow-md cursor-pointer",
                );

                const inner = (
                  <div className={base}>
                    <div className={btn}>
                      {isBoss
                        ? <Crown size={14} />
                        : status === "cleared"
                          ? <CheckCircle2 size={13} />
                          : status === "current"
                            ? <CircleDot size={13} />
                            : <Lock size={11} />
                      }
                    </div>
                    <span className="text-[9px] font-mono text-muted-foreground leading-none">
                      {ch.chapter}
                    </span>
                  </div>
                );

                return href ? (
                  <Link key={ch.chapter} href={href} title={ch.title}>
                    {inner}
                  </Link>
                ) : (
                  <div key={ch.chapter} title={ch.title}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
