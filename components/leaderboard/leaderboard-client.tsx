"use client";

import React, { useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Trophy, TrendingUp, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LeaderboardEntry {
  display_name: string;
  best_wpm: number;
  avg_accuracy: number;
  session_count: number;
  rank: number;
}

const MODES = [
  { value: "all",       label: "All Modes" },
  { value: "code",      label: "Code" },
  { value: "topic",     label: "Topic" },
  { value: "interview", label: "Interview" },
  { value: "casual",    label: "Casual" },
  { value: "quote",     label: "Quote" },
] as const;

type ModeValue = (typeof MODES)[number]["value"];

// Tier colors based on rank
function rankStyle(rank: number): string {
  if (rank === 1) return "text-yellow-400 font-bold";
  if (rank === 2) return "text-slate-300 font-bold";
  if (rank === 3) return "text-amber-600 font-bold";
  return "text-muted-foreground";
}

function rankEmoji(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

export function LeaderboardClient() {
  const [mode, setMode]       = useState<ModeValue>("all");
  const [data, setData]       = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/leaderboard?mode=${mode}`);
      if (!res.ok) throw new Error("failed");
      const json = await res.json() as { leaderboard: LeaderboardEntry[] };
      setData(json.leaderboard ?? []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-8">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-h1 flex items-center gap-3">
            <Trophy size={28} className="text-yellow-400" />
            Leaderboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Global top 50 typists ranked by personal best WPM
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchData}
          disabled={loading}
          className="gap-1.5"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>

      {/* Mode tabs */}
      <div className="flex items-center gap-1 flex-wrap border-b border-border pb-3">
        {MODES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setMode(value)}
            className={cn(
              "px-3 py-1.5 rounded text-sm font-mono transition-all border",
              mode === value
                ? "border-foreground bg-foreground text-background"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">
            Could not load leaderboard. Make sure you&apos;ve run the SQL migration.
          </p>
          <Button variant="outline" size="sm" onClick={fetchData}>
            Try again
          </Button>
        </div>
      ) : data.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-muted-foreground">No sessions found for this mode yet.</p>
          <p className="text-xs text-muted-foreground/60 mt-2">Be the first!</p>
        </div>
      ) : (
        <div className="border border-border rounded overflow-hidden">
          {/* Column headers */}
          <div className="grid grid-cols-[48px_1fr_96px_96px_80px] bg-muted/50 px-4 py-2.5 text-[11px] eyebrow border-b border-border">
            <span>Rank</span>
            <span>Typist</span>
            <span className="text-right">Best WPM</span>
            <span className="text-right">Avg Acc</span>
            <span className="text-right">Sessions</span>
          </div>

          {data.map((entry) => (
            <div
              key={entry.rank}
              className={cn(
                "grid grid-cols-[48px_1fr_96px_96px_80px] px-4 py-3 items-center border-b border-border/50 last:border-0 hover:bg-accent/30 transition-colors",
                entry.rank <= 3 && "bg-muted/20"
              )}
            >
              {/* Rank */}
              <span className={cn("font-mono text-sm", rankStyle(entry.rank))}>
                {rankEmoji(entry.rank)}
              </span>

              {/* Name */}
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-sm truncate">{entry.display_name}</span>
                {entry.rank === 1 && (
                  <span className="text-[10px] border border-yellow-500/40 text-yellow-400 rounded px-1.5 py-0.5 shrink-0">
                    #1
                  </span>
                )}
              </div>

              {/* Best WPM */}
              <div className="text-right">
                <span className={cn(
                  "font-mono font-bold tabular-nums text-sm",
                  entry.best_wpm >= 100 ? "text-yellow-400" :
                  entry.best_wpm >= 80  ? "text-emerald-400" :
                  "text-foreground"
                )}>
                  {Math.round(entry.best_wpm)}
                </span>
                <span className="text-xs text-muted-foreground ml-0.5">wpm</span>
              </div>

              {/* Accuracy */}
              <div className="text-right">
                <span className={cn(
                  "font-mono text-sm tabular-nums",
                  entry.avg_accuracy >= 97 ? "text-emerald-400" :
                  entry.avg_accuracy >= 90 ? "text-foreground" :
                  "text-muted-foreground"
                )}>
                  {entry.avg_accuracy}%
                </span>
              </div>

              {/* Sessions */}
              <div className="text-right">
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {entry.session_count}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer note */}
      {!loading && !error && data.length > 0 && (
        <p className="text-xs text-muted-foreground/50 text-center font-mono">
          <TrendingUp size={10} className="inline mr-1" />
          Rankings update after every session · Min 70% accuracy to qualify
        </p>
      )}
    </div>
  );
}
