"use client";

import { useMemo, useState } from "react";
import { Flame, Zap, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────
type Level = 0 | 1 | 2 | 3 | 4;

interface Cell {
  dateKey: string;
  date: Date;
  count: number;
  level: Level;
  isFuture: boolean;
}

interface StreakHeatmapProps {
  /** ISO date strings of every typing session in the past year */
  activityDates: string[];
}

// ── Constants ─────────────────────────────────────────────────────
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CELL_PX  = 11;   // cell size
const GAP_PX   = 2;    // gap between cells
const STEP_PX  = CELL_PX + GAP_PX;   // 13px per column/row
const DAY_LABEL_W = 26; // left gutter for day labels

// Level → tailwind classes (matches KairoKey's emerald/success palette)
const LEVEL_STYLE: Record<Level, string> = {
  0: "bg-muted/50 border border-border/40",
  1: "bg-emerald-500/20 border border-emerald-500/30",
  2: "bg-emerald-500/50 border border-emerald-500/60",
  3: "bg-emerald-600/75 border border-emerald-600/80",
  4: "bg-emerald-600 border border-emerald-700",
};

// ── Helpers ───────────────────────────────────────────────────────
function getLevel(count: number): Level {
  if (count === 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ── Tooltip ───────────────────────────────────────────────────────
function HeatTooltip({ cell, x, y }: { cell: Cell; x: number; y: number }) {
  const label = cell.date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  return (
    <div
      className="fixed z-50 pointer-events-none bg-card border border-border rounded px-2.5 py-1.5 text-xs font-mono shadow-lg"
      style={{ left: x + 12, top: y - 36 }}
    >
      <span className="text-foreground font-semibold">
        {cell.count === 0 ? "No sessions" : `${cell.count} session${cell.count !== 1 ? "s" : ""}`}
      </span>
      <span className="text-muted-foreground ml-1.5">{label}</span>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────
export function StreakHeatmap({ activityDates }: StreakHeatmapProps) {
  const [hovered, setHovered] = useState<{ cell: Cell; x: number; y: number } | null>(null);

  const data = useMemo(() => {
    // ── Build day-count map ─────────────────────────────────────
    const counts = new Map<string, number>();
    for (const iso of activityDates) {
      const k = iso.slice(0, 10);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = dateKey(today);

    // ── Build 52-week grid (Sun-Sat columns) ────────────────────
    // Start on the Sunday 51 full weeks before this week's Sunday
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - today.getDay() - 51 * 7);

    const WEEKS = 52;
    const weeks: Cell[][] = [];
    const monthLabels: Array<{ month: string; weekIdx: number }> = [];
    let curMonth = -1;

    const cur = new Date(startDate);
    for (let w = 0; w < WEEKS; w++) {
      // Check if month changes at start of this week
      if (cur.getMonth() !== curMonth) {
        monthLabels.push({ month: MONTHS[cur.getMonth()], weekIdx: w });
        curMonth = cur.getMonth();
      }
      const week: Cell[] = [];
      for (let d = 0; d < 7; d++) {
        const k = dateKey(cur);
        const isFuture = cur > today;
        const count = isFuture ? 0 : (counts.get(k) ?? 0);
        week.push({ dateKey: k, date: new Date(cur), count, level: isFuture ? 0 : getLevel(count), isFuture });
        cur.setDate(cur.getDate() + 1);
      }
      weeks.push(week);
    }

    // ── Current streak ──────────────────────────────────────────
    let currentStreak = 0;
    const probe = new Date(today);
    // Start from today; if no session today, allow going back to yesterday
    while (true) {
      const k = dateKey(probe);
      if (counts.has(k)) {
        currentStreak++;
        probe.setDate(probe.getDate() - 1);
      } else if (k === todayKey && currentStreak === 0) {
        // today not yet typed — check from yesterday
        probe.setDate(probe.getDate() - 1);
        if (!counts.has(dateKey(probe))) break;
      } else {
        break;
      }
    }

    // ── Longest streak & active days ────────────────────────────
    let longestStreak = 0;
    let streak = 0;
    let totalActiveDays = 0;
    for (const week of weeks) {
      for (const cell of week) {
        if (cell.isFuture) continue;
        if (cell.count > 0) {
          streak++;
          totalActiveDays++;
          longestStreak = Math.max(longestStreak, streak);
        } else {
          streak = 0;
        }
      }
    }

    // ── This month sessions ─────────────────────────────────────
    const thisM = today.getMonth();
    const thisY = today.getFullYear();
    const thisMonthSessions = activityDates.filter((iso) => {
      const d = new Date(iso);
      return d.getMonth() === thisM && d.getFullYear() === thisY;
    }).length;

    return { weeks, monthLabels, currentStreak, longestStreak, totalActiveDays, thisMonthSessions };
  }, [activityDates]);

  const { weeks, monthLabels, currentStreak, longestStreak, totalActiveDays, thisMonthSessions } = data;

  const gridW = 52 * STEP_PX - GAP_PX; // total grid width

  return (
    <div className="border border-border rounded bg-card p-6 flex flex-col gap-5">
      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <CalendarDays size={15} className="text-muted-foreground" />
          <span className="eyebrow">Typing Activity</span>
        </div>

        {/* Streak stats */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <Flame
              size={13}
              className={cn(
                "transition-colors",
                currentStreak > 0 ? "text-orange-500" : "text-muted-foreground"
              )}
            />
            <span className="font-bold tabular-nums text-foreground">{currentStreak}</span>
            <span className="text-muted-foreground">day streak</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
            <Zap size={12} />
            <span className="tabular-nums text-foreground font-semibold">{longestStreak}</span>
            <span>best</span>
          </div>
          <div className="text-xs font-mono text-muted-foreground">
            <span className="text-foreground font-semibold tabular-nums">{totalActiveDays}</span> active days
          </div>
        </div>
      </div>

      {/* ── Grid ────────────────────────────────────────────────── */}
      <div className="overflow-x-auto pb-1">
        <div className="relative" style={{ width: DAY_LABEL_W + gridW + "px" }}>

          {/* Month labels */}
          <div
            className="flex mb-2 text-[10px] font-mono text-muted-foreground"
            style={{ marginLeft: DAY_LABEL_W + "px" }}
          >
            {monthLabels.map(({ month, weekIdx }, i) => {
              const nextIdx = monthLabels[i + 1]?.weekIdx ?? 52;
              const spanW = (nextIdx - weekIdx) * STEP_PX - GAP_PX;
              return (
                <div
                  key={`${month}-${weekIdx}`}
                  style={{ width: spanW + "px", flexShrink: 0 }}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {month}
                </div>
              );
            })}
          </div>

          {/* Day labels + week columns */}
          <div className="flex" style={{ gap: GAP_PX + "px" }}>
            {/* Day labels (Mon, Wed, Fri only) */}
            <div
              className="flex flex-col text-[9px] font-mono text-muted-foreground"
              style={{ width: DAY_LABEL_W + "px", gap: GAP_PX + "px", flexShrink: 0 }}
            >
              {["S","M","T","W","T","F","S"].map((label, i) => (
                <div
                  key={i}
                  className="flex items-center justify-end pr-1.5"
                  style={{ height: CELL_PX + "px" }}
                >
                  {/* Show Mon, Wed, Fri only */}
                  {(i === 1 || i === 3 || i === 5) ? label : ""}
                </div>
              ))}
            </div>

            {/* Week columns */}
            {weeks.map((week, wi) => (
              <div
                key={wi}
                className="flex flex-col"
                style={{ gap: GAP_PX + "px" }}
              >
                {week.map((cell, di) => (
                  <div
                    key={di}
                    className={cn(
                      "rounded-[2px] transition-all duration-100",
                      !cell.isFuture && "cursor-default hover:opacity-80 hover:scale-110 hover:ring-1 hover:ring-foreground/30",
                      cell.isFuture ? "opacity-0 pointer-events-none" : LEVEL_STYLE[cell.level]
                    )}
                    style={{ width: CELL_PX + "px", height: CELL_PX + "px" }}
                    onMouseEnter={(e) => !cell.isFuture && setHovered({ cell, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => !cell.isFuture && setHovered((h) => h ? { ...h, x: e.clientX, y: e.clientY } : null)}
                    onMouseLeave={() => setHovered(null)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Footer: legend + month count ────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <span className="text-xs font-mono text-muted-foreground">
          <span className="text-foreground font-semibold tabular-nums">{thisMonthSessions}</span> sessions this month
        </span>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as Level[]).map((l) => (
            <div
              key={l}
              className={cn("rounded-[2px]", LEVEL_STYLE[l])}
              style={{ width: CELL_PX + "px", height: CELL_PX + "px" }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Tooltip */}
      {hovered && <HeatTooltip cell={hovered.cell} x={hovered.x} y={hovered.y} />}
    </div>
  );
}
