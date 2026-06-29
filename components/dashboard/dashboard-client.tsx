"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, ArrowUpDown, Flame, Trophy } from "lucide-react";
import { SessionCalendar, type DateRange } from "./session-calendar";
import { StreakHeatmap } from "./streak-heatmap";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { BarChart2, TrendingUp, Clock, Target, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Database } from "@/lib/supabase/types";
import { AchievementsPanel } from "@/components/dashboard/achievements-panel";
import { KeyboardHeatmap } from "@/components/dashboard/keyboard-heatmap";
import { ProgressiveFingerHeatmap } from "@/components/dashboard/progressive-finger-heatmap";

type TypingSession = Database["public"]["Tables"]["typing_sessions"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface DashboardClientProps {
  profile: Profile | null;
  sessions: Omit<TypingSession, "keystroke_log" | "category_latency" | "finger_latency">[];
  userId: string;
  /** ISO timestamps of all sessions in the past year — powers the streak heatmap */
  activityDates: string[];
}

// ── Metric card ──────────────────────────────────────────────
function MetricCard({
  label,
  value,
  subtext,
  accent,
}: {
  label: string;
  value: string;
  subtext?: string;
  accent?: string;
}) {
  return (
    <div className="border border-border rounded bg-card p-5 flex flex-col gap-1">
      <div className={cn("font-mono font-bold text-3xl tabular-nums leading-none", accent)}>
        {value}
      </div>
      <div className="eyebrow mt-1">{label}</div>
      {subtext && <div className="text-xs text-muted-foreground">{subtext}</div>}
    </div>
  );
}

// ── Custom tooltip for charts ────────────────────────────────
function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground mb-1 font-mono">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="font-mono">
          <span className="text-muted-foreground">{entry.name}: </span>
          <span className="font-semibold">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export function DashboardClient({ profile, sessions, userId, activityDates }: DashboardClientProps) {
  const [activeMode, setActiveMode] = useState<string>("all");
  const [sessionFilter, setSessionFilter] = useState<"date-desc" | "date-asc" | "wpm-desc" | "wpm-asc">("date-desc");
  const [sessionsExpanded, setSessionsExpanded] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>({ from: null, to: null });
  const SESSIONS_PREVIEW = 3;

  // ── Date-filtered sessions ─────────────────────────────────
  const filteredSessions = useMemo(() => {
    if (!dateRange.from && !dateRange.to) return sessions;
    return sessions.filter((s) => {
      const d = new Date(new Date(s.created_at).getFullYear(), new Date(s.created_at).getMonth(), new Date(s.created_at).getDate());
      if (dateRange.from && d < dateRange.from) return false;
      if (dateRange.to   && d > dateRange.to)   return false;
      return true;
    });
  }, [sessions, dateRange]);

  // ── Computed stats ──────────────────────────────────────────
  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return { avgWpm: 0, bestWpm: 0, avgAccuracy: 0, totalSessions: 0, totalTime: 0 };
    }
    const avgWpm = sessions.reduce((s, x) => s + x.wpm, 0) / sessions.length;
    const bestWpm = Math.max(...sessions.map((x) => x.wpm));
    const avgAccuracy = sessions.reduce((s, x) => s + x.accuracy, 0) / sessions.length;
    const totalTime = sessions.reduce((s, x) => s + x.duration_ms, 0);
    return {
      avgWpm: Math.round(avgWpm),
      bestWpm: Math.round(bestWpm),
      avgAccuracy: Math.round(avgAccuracy * 10) / 10,
      totalSessions: sessions.length,
      totalTime,
    };
  }, [sessions]);

  // ── Chart data (last 20 sessions chronological) ─────────────
  const chartData = useMemo(() => {
    const filtered = activeMode === "all"
      ? sessions
      : sessions.filter((s) => s.mode === activeMode);
    return [...filtered]
      .reverse()
      .slice(-20)
      .map((s, i) => ({
        index: i + 1,
        wpm: Math.round(s.wpm),
        accuracy: Math.round(s.accuracy),
        date: new Date(s.created_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
      }));
  }, [sessions, activeMode]);

  // ── Mode breakdown ──────────────────────────────────────────
  const modeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    sessions.forEach((s) => {
      counts[s.mode] = (counts[s.mode] ?? 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [sessions]);

  const totalTimeFmt = useMemo(() => {
    const mins = Math.floor(stats.totalTime / 60000);
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  }, [stats.totalTime]);

  const wpmDelta = useMemo(() => {
    if (sessions.length < 5) return null;
    const first5 = sessions.slice(-5).reduce((s, x) => s + x.wpm, 0) / 5;
    const last5 = sessions.slice(0, 5).reduce((s, x) => s + x.wpm, 0) / 5;
    return Math.round(last5 - first5);
  }, [sessions]);

  const handleExport = () => {
    window.open("/api/export-data", "_blank");
  };

  if (sessions.length === 0) {
    return (
      <div className="container-main py-16 text-center">
        <h1 className="page-h1 mb-4">Your Dashboard</h1>
        <p className="text-muted-foreground mb-8">
          No sessions yet. Start your first typing session to see stats here.
        </p>
        <Button asChild>
          <a href="/test">Start Practicing</a>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-10">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-h1">Dashboard</h1>
          {profile && (
            <p className="text-muted-foreground mt-1">
              {profile.display_name || "Typist"} ·{" "}
              <span className="capitalize">{profile.persona} persona</span>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="gap-1.5"
          >
            <Download size={13} />
            Export Data
          </Button>
          <Button asChild size="sm">
            <a href="/test" className="gap-1.5 inline-flex items-center">
              <TrendingUp size={13} />
              Practice
            </a>
          </Button>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Best WPM"
          value={stats.bestWpm.toString()}
          subtext="Personal best"
          accent="text-foreground"
        />
        <MetricCard
          label="Avg WPM"
          value={stats.avgWpm.toString()}
          subtext={
            wpmDelta !== null
              ? `${wpmDelta >= 0 ? "+" : ""}${wpmDelta} WPM trend`
              : "Keep practicing"
          }
        />
        <MetricCard
          label="Avg Accuracy"
          value={`${stats.avgAccuracy}%`}
          subtext={stats.avgAccuracy >= 97 ? "Excellent" : stats.avgAccuracy >= 92 ? "Good" : "Needs work"}
          accent={
            stats.avgAccuracy >= 97
              ? "text-[--success-state]"
              : stats.avgAccuracy >= 92
              ? "text-[--warning-text]"
              : "text-destructive"
          }
        />
        <MetricCard
          label="Total Practice"
          value={totalTimeFmt}
          subtext={`${stats.totalSessions} sessions`}
        />
      </div>

      {/* ── Streak + Personal Bests banner ─────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Streak card */}
        <div className="border border-border rounded bg-card p-5 flex items-center gap-5">
          <div className="flex-shrink-0 w-14 h-14 rounded-full bg-orange-500/10 flex items-center justify-center">
            <Flame size={28} className={cn(
              "transition-colors",
              (profile as any)?.current_streak >= 7
                ? "text-orange-400"
                : (profile as any)?.current_streak >= 3
                ? "text-amber-400"
                : "text-muted-foreground"
            )} />
          </div>
          <div className="flex flex-col">
            <div className="font-mono font-bold text-4xl tabular-nums leading-none">
              {(profile as any)?.current_streak ?? 0}
              <span className="text-lg font-normal text-muted-foreground ml-1">days</span>
            </div>
            <div className="eyebrow mt-1">Current Streak</div>
            {((profile as any)?.longest_streak ?? 0) > 0 && (
              <div className="text-xs text-muted-foreground mt-0.5">
                Best: {(profile as any)?.longest_streak} days
              </div>
            )}
          </div>
        </div>

        {/* Personal Bests card */}
        <div className="border border-border rounded bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Trophy size={14} className="text-amber-500" />
            <span className="eyebrow">Personal Bests</span>
          </div>
          {Object.keys((profile as any)?.personal_bests ?? {}).length === 0 ? (
            <p className="text-xs text-muted-foreground">Complete a session to set your first PB!</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {Object.entries((profile as any)?.personal_bests ?? {}).map(([mode, wpm]) => (
                <div key={mode} className="flex flex-col items-center border border-border rounded px-3 py-2 min-w-[72px] bg-background">
                  <span className="font-mono font-bold text-xl tabular-nums leading-none text-foreground">{Math.round(wpm as number)}</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-widest font-mono">{mode}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border border-border rounded bg-card overflow-hidden flex flex-col lg:flex-row">
        {/* LEFT: Streak heatmap — no outer border, sits inside the card */}
        <div className="lg:border-r border-border border-b lg:border-b-0 shrink-0">
          <StreakHeatmap activityDates={activityDates} noBorder />
        </div>

        {/* RIGHT: Recent sessions */}
        <div className="flex flex-col flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border flex-wrap">
            <div className="flex items-center gap-2">
              <Clock size={13} className="text-muted-foreground" />
              <span className="eyebrow">Recent Sessions</span>
              <span className="text-xs text-muted-foreground font-mono">
                ({filteredSessions.length}{filteredSessions.length !== sessions.length ? ` of ${sessions.length}` : ""})
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <ArrowUpDown size={11} className="text-muted-foreground" />
              {([
                { key: "date-desc", label: "Newest" },
                { key: "date-asc",  label: "Oldest" },
                { key: "wpm-desc",  label: "WPM ↓" },
                { key: "wpm-asc",   label: "WPM ↑" },
              ] as const).map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setSessionFilter(key)}
                  className={cn(
                    "px-2 py-0.5 rounded text-[11px] font-mono transition-colors border",
                    sessionFilter === key
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
              <SessionCalendar value={dateRange} onChange={setDateRange} />
            </div>
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[1fr_64px_64px_64px_80px] text-xs eyebrow border-b border-border px-4 py-2 bg-muted/40">
            <span>Mode</span>
            <span className="text-right">WPM</span>
            <span className="text-right">Acc</span>
            <span className="text-right">Time</span>
            <span className="text-right">Date</span>
          </div>

          {/* Rows — scrollable */}
          <div className="overflow-y-auto max-h-[120px] scrollbar-thin">
            {filteredSessions.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground font-mono">
                No sessions in this range.
              </div>
            ) : (
              [...filteredSessions]
                .sort((a, b) => {
                  if (sessionFilter === "date-desc") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                  if (sessionFilter === "date-asc")  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
                  if (sessionFilter === "wpm-desc")  return b.wpm - a.wpm;
                  return a.wpm - b.wpm;
                })
                .map((session) => (
                  <div
                    key={session.id}
                    className="grid grid-cols-[1fr_64px_64px_64px_80px] text-sm px-4 py-2.5 border-b border-border/40 last:border-0 hover:bg-accent/30 transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {session.mode}
                      </Badge>
                    </div>
                    <div className="font-mono text-right tabular-nums text-sm">
                      {Math.round(session.wpm)}
                    </div>
                    <div className={cn(
                      "font-mono text-right tabular-nums text-sm",
                      session.accuracy >= 97 ? "text-[--success-state]"
                      : session.accuracy >= 92 ? "text-[--warning-text]"
                      : "text-destructive"
                    )}>
                      {Math.round(session.accuracy)}%
                    </div>
                    <div className="font-mono text-right tabular-nums text-muted-foreground text-sm">
                      {Math.round(session.duration_ms / 1000)}s
                    </div>
                    <div className="text-right text-muted-foreground text-xs">
                      {new Date(session.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      <div className="border border-border rounded bg-card p-6">
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-2">
            <BarChart2 size={15} className="text-muted-foreground" />
            <span className="eyebrow">WPM Over Time</span>
          </div>
          {/* Mode filter */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {["all", ...modeCounts.map(([m]) => m)].map((mode) => (
              <button
                key={mode}
                onClick={() => setActiveMode(mode)}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-mono transition-colors border",
                  activeMode === mode
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-muted-foreground hover:border-muted-foreground"
                )}
              >
                {mode === "all" ? "All" : mode}
              </button>
            ))}
          </div>
        </div>
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, bottom: 0, left: -15 }}>
              <defs>
                <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--foreground)" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="var(--foreground)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}
                axisLine={false}
                tickLine={false}
                domain={["auto", "auto"]}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="wpm"
                name="WPM"
                stroke="var(--foreground)"
                strokeWidth={1.5}
                fill="url(#wpmGrad)"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0, fill: "var(--foreground)" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">
            Need at least 2 sessions to chart progress
          </div>
        )}
      </div>

      {/* Accuracy chart */}
      <div className="border border-border rounded bg-card p-6">
        <div className="flex items-center gap-2 mb-6">
          <Target size={15} className="text-muted-foreground" />
          <span className="eyebrow">Accuracy Over Time</span>
        </div>
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, bottom: 0, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}
                axisLine={false}
                tickLine={false}
                domain={[80, 100]}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="accuracy"
                name="Accuracy %"
                stroke="var(--success-state)"
                strokeWidth={1.5}
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0, fill: "var(--success-state)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-24 flex items-center justify-center text-sm text-muted-foreground">
            Need more sessions to track accuracy
          </div>
        )}
      </div>



      {/* Mode breakdown */}
      {modeCounts.length > 1 && (
        <div>
          <p className="eyebrow mb-4">Sessions by Mode</p>
          <div className="flex flex-wrap gap-2">
            {modeCounts.map(([mode, count]) => (
              <div
                key={mode}
                className="border border-border rounded px-3 py-2 flex items-center gap-2 bg-card"
              >
                <span className="font-mono text-sm capitalize">{mode}</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {count} session{count !== 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Progressive Finger Heatmap ─────────────────── */}
      <ProgressiveFingerHeatmap />

      {/* ── Keyboard Key Heatmap (character-level) ────────── */}
      <KeyboardHeatmap />

      {/* ── Achievements ────────────────────────────────────────── */}
      <AchievementsPanel sessions={sessions} profile={profile} />

      {/* Settings link */}
      <div className="border-t border-border pt-6 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Your data is private and never sold.
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" asChild>
            <a href="/settings">Settings & Data Rights</a>
          </Button>
        </div>
      </div>
    </div>
  );
}
