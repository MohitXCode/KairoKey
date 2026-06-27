"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Flame, Zap, CalendarDays, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────
type Level = 0 | 1 | 2 | 3 | 4;

interface StreakHeatmapProps {
  activityDates: string[];
}

// ── Constants ─────────────────────────────────────────────────────
const MONTHS_FULL = ["January","February","March","April","May","June",
                     "July","August","September","October","November","December"];
const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun",
                      "Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS = ["S","M","T","W","T","F","S"];
const CELL_PX = 34; // bigger cells for monthly view

// Level → style
const LEVEL_STYLE: Record<Level, string> = {
  0: "bg-muted/50 border border-border/40",
  1: "bg-emerald-500/20 border border-emerald-500/30",
  2: "bg-emerald-500/50 border border-emerald-500/60",
  3: "bg-emerald-600/75 border border-emerald-600/80",
  4: "bg-emerald-600 border border-emerald-700",
};

function getLevel(count: number): Level {
  if (count === 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

function toYYYYMM(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function toYYYYMMDD(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function monthLabel(yyyymm: string) {
  const [y, m] = yyyymm.split("-").map(Number);
  return `${MONTHS_FULL[m - 1]} ${y}`;
}

// ── Main Component ─────────────────────────────────────────────────
export function StreakHeatmap({ activityDates }: StreakHeatmapProps) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);
  const currentMonthKey = toYYYYMM(today);

  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Derived data ─────────────────────────────────────────────────
  const { dayCounts, streakStats, availableMonths } = useMemo(() => {
    // Build day-count map
    const dayCounts = new Map<string, number>();
    for (const iso of activityDates) {
      const k = iso.slice(0, 10);
      dayCounts.set(k, (dayCounts.get(k) ?? 0) + 1);
    }

    // ── Current streak ──────────────────────────────────────────
    let currentStreak = 0;
    const probe = new Date(today);
    // If today has no sessions yet, we still allow the streak from yesterday
    const todayKey = toYYYYMMDD(today);
    if (!dayCounts.has(todayKey)) probe.setDate(probe.getDate() - 1);
    while (dayCounts.has(toYYYYMMDD(probe))) {
      currentStreak++;
      probe.setDate(probe.getDate() - 1);
    }

    // ── Longest streak (all time in data) ───────────────────────
    let longestStreak = 0, streak = 0, totalActiveDays = 0;
    const allKeys = [...dayCounts.keys()].sort();
    let prev: Date | null = null;
    for (const k of allKeys) {
      totalActiveDays++;
      const cur = new Date(k);
      if (prev) {
        const diff = (cur.getTime() - prev.getTime()) / 86400000;
        streak = diff === 1 ? streak + 1 : 1;
      } else {
        streak = 1;
      }
      longestStreak = Math.max(longestStreak, streak);
      prev = cur;
    }

    // ── Available months (from data + current month) ─────────────
    const monthSet = new Set<string>();
    monthSet.add(currentMonthKey);
    for (const iso of activityDates) {
      const d = new Date(iso);
      if (!isNaN(d.getTime())) monthSet.add(toYYYYMM(d));
    }
    // Sort descending (newest first) and exclude future months
    const availableMonths = [...monthSet]
      .filter(m => m <= currentMonthKey)
      .sort((a, b) => b.localeCompare(a));

    return {
      dayCounts,
      streakStats: { currentStreak, longestStreak, totalActiveDays },
      availableMonths,
    };
  }, [activityDates, today, currentMonthKey]);

  // ── Calendar grid for selected month ─────────────────────────────
  const { calendarCells, monthSessionCount } = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay  = new Date(year, month, 0);
    const startDow = firstDay.getDay(); // 0=Sun
    const daysInMonth = lastDay.getDate();

    // Pad leading empty cells
    const cells: Array<{ day: number | null; count: number; level: Level; dateKey: string; isFuture: boolean }> = [];
    for (let i = 0; i < startDow; i++) {
      cells.push({ day: null, count: 0, level: 0, dateKey: "", isFuture: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month - 1, d);
      const dk = toYYYYMMDD(dt);
      const isFuture = dt > today;
      const count = isFuture ? 0 : (dayCounts.get(dk) ?? 0);
      cells.push({ day: d, count, level: isFuture ? 0 : getLevel(count), dateKey: dk, isFuture });
    }
    // Pad trailing to complete last row
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, count: 0, level: 0, dateKey: "", isFuture: false });
    }

    // Count sessions for this month
    const monthSessionCount = [...dayCounts.entries()]
      .filter(([k]) => k.startsWith(selectedMonth))
      .reduce((sum, [, v]) => sum + v, 0);

    return { calendarCells: cells, monthSessionCount };
  }, [selectedMonth, dayCounts, today]);

  const { currentStreak, longestStreak, totalActiveDays } = streakStats;
  const rows = Math.ceil(calendarCells.length / 7);
  const isCurrentMonth = selectedMonth === currentMonthKey;

  // Months available as "past" (excluding current)
  const pastMonths = availableMonths.filter(m => m !== currentMonthKey);

  return (
    <div className="border border-border rounded bg-card p-6 flex flex-col gap-5">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <CalendarDays size={15} className="text-muted-foreground" />
          <span className="eyebrow">Typing Activity</span>
        </div>

        {/* Streak stats */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <Flame size={13} className={cn("transition-colors", currentStreak > 0 ? "text-orange-500" : "text-muted-foreground")} />
            <span className="font-bold tabular-nums">{currentStreak}</span>
            <span className="text-muted-foreground">day streak</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
            <Zap size={12} />
            <span className="font-semibold tabular-nums text-foreground">{longestStreak}</span>
            <span>best</span>
          </div>
          <div className="text-xs font-mono text-muted-foreground">
            <span className="font-semibold tabular-nums text-foreground">{totalActiveDays}</span> active days
          </div>
        </div>
      </div>

      {/* ── Month title + dropdown ───────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-mono font-semibold">
            {monthLabel(selectedMonth)}
            {isCurrentMonth && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">(current)</span>
            )}
          </p>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">
            <span className="font-semibold text-foreground tabular-nums">{monthSessionCount}</span> sessions this month
          </p>
        </div>

        {/* Past month dropdown — only shown when past months exist */}
        {pastMonths.length > 0 && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-mono transition-colors",
                dropdownOpen
                  ? "border-foreground text-foreground bg-foreground/5"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/50"
              )}
            >
              {isCurrentMonth ? "History" : MONTHS_SHORT[parseInt(selectedMonth.split("-")[1]) - 1] + " " + selectedMonth.split("-")[0]}
              <ChevronDown size={11} className={cn("transition-transform", dropdownOpen && "rotate-180")} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 z-30 bg-card border border-border rounded shadow-lg py-1 min-w-[140px] animate-fade-up">
                {/* "Current month" option at top */}
                <button
                  onClick={() => { setSelectedMonth(currentMonthKey); setDropdownOpen(false); }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-xs font-mono transition-colors",
                    selectedMonth === currentMonthKey
                      ? "text-foreground bg-foreground/5"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {MONTHS_SHORT[today.getMonth()]} {today.getFullYear()}
                  <span className="ml-1.5 opacity-50 text-[10px]">current</span>
                </button>
                <div className="border-t border-border/50 my-1" />
                {pastMonths.map((m) => (
                  <button
                    key={m}
                    onClick={() => { setSelectedMonth(m); setDropdownOpen(false); }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-xs font-mono transition-colors",
                      selectedMonth === m
                        ? "text-foreground bg-foreground/5"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    {monthLabel(m)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Calendar grid ────────────────────────────────────────── */}
      <div>
        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 mb-2">
          {DAY_LABELS.map((d, i) => (
            <div key={i} className="text-center text-[10px] font-mono text-muted-foreground">
              {d}
            </div>
          ))}
        </div>

        {/* Cells grid */}
        <div
          className="grid grid-cols-7 gap-1.5"
        >
          {calendarCells.map((cell, i) => {
            if (!cell.day) {
              return <div key={i} />;
            }
            return (
              <div
                key={i}
                className={cn(
                  "relative flex flex-col items-center justify-center rounded-md transition-all duration-100 group",
                  !cell.isFuture
                    ? LEVEL_STYLE[cell.level]
                    : "bg-muted/20 border border-border/20 opacity-30",
                )}
                style={{ aspectRatio: "1", minHeight: "32px" }}
                title={cell.isFuture ? "" : `${cell.dateKey}: ${cell.count} session${cell.count !== 1 ? "s" : ""}`}
              >
                <span
                  className={cn(
                    "text-[11px] font-mono tabular-nums leading-none",
                    cell.count > 0 && !cell.isFuture ? "text-foreground font-semibold" : "text-muted-foreground"
                  )}
                >
                  {cell.day}
                </span>
                {cell.count > 0 && !cell.isFuture && (
                  <span className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 leading-none mt-0.5 tabular-nums">
                    {cell.count}
                  </span>
                )}

                {/* Hover tooltip */}
                {!cell.isFuture && (
                  <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex z-20 pointer-events-none">
                    <div className="bg-card border border-border rounded px-2 py-1 text-[10px] font-mono shadow-md whitespace-nowrap">
                      {cell.count === 0 ? "No sessions" : `${cell.count} session${cell.count !== 1 ? "s" : ""}`}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Footer legend ────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono text-muted-foreground">
        <span>Less</span>
        {([0, 1, 2, 3, 4] as Level[]).map((l) => (
          <div key={l} className={cn("w-3 h-3 rounded-[2px]", LEVEL_STYLE[l])} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
