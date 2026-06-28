"use client";

import React, { useMemo, useState } from "react";
import { computeAchievements, TIER_STYLES, type Achievement } from "@/lib/achievements";
import { cn } from "@/lib/utils";
import { Lock } from "lucide-react";

interface AchievementsPanelProps {
  sessions: Array<{ wpm: number; accuracy: number; mode: string }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  profile: any | null;
}

type TierFilter = "all" | "earned" | "locked";

export function AchievementsPanel({ sessions, profile }: AchievementsPanelProps) {
  const [filter, setFilter] = useState<TierFilter>("all");

  const achievements = useMemo(
    () => computeAchievements(sessions, profile),
    [sessions, profile]
  );

  const filtered = useMemo(() => {
    if (filter === "earned") return achievements.filter((a) => a.earned);
    if (filter === "locked") return achievements.filter((a) => !a.earned);
    return achievements;
  }, [achievements, filter]);

  const earned = achievements.filter((a) => a.earned).length;
  const total  = achievements.length;

  return (
    <div className="border border-border rounded bg-card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Achievements</span>
          <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
            {earned}/{total}
          </span>
        </div>

        {/* Progress bar */}
        <div className="flex-1 max-w-[160px] h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-foreground rounded-full transition-all duration-700"
            style={{ width: `${(earned / total) * 100}%` }}
          />
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1">
          {(["all", "earned", "locked"] as TierFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-2.5 py-0.5 rounded text-xs font-mono capitalize transition-colors border",
                filter === f
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-muted-foreground"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Badge grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filtered.map((ach) => (
          <AchievementCard key={ach.id} achievement={ach} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-xs text-muted-foreground py-4">
          {filter === "earned"
            ? "No badges earned yet — keep practicing!"
            : "All badges unlocked! 🎉"}
        </p>
      )}
    </div>
  );
}

function AchievementCard({ achievement: ach }: { achievement: Achievement }) {
  const tierStyle = TIER_STYLES[ach.tier];

  return (
    <div
      className={cn(
        "relative flex flex-col items-center gap-1.5 p-3 rounded border text-center transition-all duration-200",
        ach.earned
          ? cn("shadow-sm", tierStyle)
          : "border-border bg-background opacity-50 grayscale"
      )}
      title={ach.description}
    >
      {/* Lock overlay for unearned */}
      {!ach.earned && (
        <div className="absolute top-1.5 right-1.5">
          <Lock size={9} className="text-muted-foreground/50" />
        </div>
      )}

      {/* Icon */}
      <span className="text-2xl leading-none select-none">{ach.icon}</span>

      {/* Title */}
      <span className="text-[11px] font-semibold leading-tight">{ach.title}</span>

      {/* Description */}
      <span className="text-[10px] text-muted-foreground leading-tight opacity-80">
        {ach.description}
      </span>

      {/* Progress bar (for locked badges) */}
      {!ach.earned && ach.progress > 0 && (
        <div className="w-full h-1 bg-muted rounded-full overflow-hidden mt-0.5">
          <div
            className="h-full bg-muted-foreground/40 rounded-full transition-all duration-500"
            style={{ width: `${ach.progress}%` }}
          />
        </div>
      )}

      {/* Tier label */}
      <span className={cn(
        "text-[9px] font-mono uppercase tracking-widest opacity-60",
        ach.earned ? "" : "text-muted-foreground"
      )}>
        {ach.tier}
      </span>
    </div>
  );
}
