"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Flame, Zap, CalendarDays, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Level = 0 | 1 | 2 | 3 | 4;

interface StreakHeatmapProps {
  activityDates: string[];
  /** Render without the outer border/card shell (for embedding inside another card) */
  noBorder?: boolean;
}

const MONTHS_FULL  = ["January","February","March","April","May","June",
                      "July","August","September","October","November","December"];
const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun",
                      "Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS   = ["S","M","T","W","T","F","S"];

// Small GitHub-style cells
const CELL  = 12; // px
const GAP   =  2; // px
const STEP  = CELL + GAP;
const DAY_W = 18; // left gutter for day labels

const LEVEL_STYLE: Record<Level, string> = {
  0: "bg-muted/60 border border-border/40",
  1: "bg-emerald-500/25 border border-emerald-500/40",
  2: "bg-emerald-500/55 border border-emerald-500/65",
  3: "bg-emerald-600/80 border border-emerald-700/80",
  4: "bg-emerald-600   border border-emerald-700",
};

function getLevel(n: number): Level {
  if (n === 0) return 0;
  if (n === 1) return 1;
  if (n <= 3)  return 2;
  if (n <= 6)  return 3;
  return 4;
}

function toYM(d: Date)   { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
function toYMD(d: Date)  { return `${toYM(d)}-${String(d.getDate()).padStart(2,"0")}`; }
function monthFull(ym: string) {
  const [y,m] = ym.split("-").map(Number);
  return `${MONTHS_FULL[m-1]} ${y}`;
}

// ── Hover tooltip (fixed positioning) ────────────────────────────
function Tip({ label, x, y }: { label: string; x: number; y: number }) {
  return (
    <div
      className="fixed z-50 pointer-events-none bg-card border border-border rounded px-2 py-1 text-[10px] font-mono shadow-lg whitespace-nowrap"
      style={{ left: x + 10, top: y - 32 }}
    >
      {label}
    </div>
  );
}

export function StreakHeatmap({ activityDates, noBorder }: StreakHeatmapProps) {
  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);
  const curYM = toYM(today);

  const [selectedYM, setSelectedYM] = useState(curYM);
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null);
  const ddRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ddRef.current && !ddRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // ── Global stats + available months ──────────────────────────
  const { dayCounts, currentStreak, longestStreak, totalActiveDays, availableMonths } =
    useMemo(() => {
      const dayCounts = new Map<string, number>();
      for (const iso of activityDates) {
        const k = iso.slice(0, 10);
        dayCounts.set(k, (dayCounts.get(k) ?? 0) + 1);
      }

      // Current streak
      let currentStreak = 0;
      const probe = new Date(today);
      if (!dayCounts.has(toYMD(probe))) probe.setDate(probe.getDate() - 1);
      while (dayCounts.has(toYMD(probe))) {
        currentStreak++;
        probe.setDate(probe.getDate() - 1);
      }

      // Longest streak + total active days
      let longestStreak = 0, streak = 0, totalActiveDays = 0;
      let prev: Date | null = null;
      for (const k of [...dayCounts.keys()].sort()) {
        totalActiveDays++;
        const cur = new Date(k);
        if (prev && (cur.getTime() - prev.getTime()) / 86400000 === 1) streak++;
        else streak = 1;
        longestStreak = Math.max(longestStreak, streak);
        prev = cur;
      }

      // All months that have data, plus current month, newest first
      const mset = new Set<string>([curYM]);
      for (const iso of activityDates) {
        const d = new Date(iso);
        if (!isNaN(d.getTime())) mset.add(toYM(d));
      }
      const availableMonths = [...mset].filter(m => m <= curYM).sort((a,b) => b.localeCompare(a));

      return { dayCounts, currentStreak, longestStreak, totalActiveDays, availableMonths };
    }, [activityDates, today, curYM]);

  // ── Build week-column grid for selected month ─────────────────
  const { weeks, monthSessions } = useMemo(() => {
    const [y, m] = selectedYM.split("-").map(Number);
    const firstDay  = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const startDow  = firstDay.getDay(); // 0=Sun

    // Build 7-row structure (rows = days of week, columns = weeks)
    // Allocate a flat array with leading empty slots
    const totalSlots = startDow + daysInMonth;
    const numWeeks   = Math.ceil(totalSlots / 7);

    // weeks[col][row] — column = week, row = day of week
    type Cell = { day: number | null; count: number; level: Level; dk: string; isFuture: boolean };
    const weeks: Cell[][] = Array.from({ length: numWeeks }, () =>
      Array.from({ length: 7 }, () => ({ day: null, count: 0, level: 0 as Level, dk: "", isFuture: false }))
    );

    for (let d = 1; d <= daysInMonth; d++) {
      const slot = startDow + d - 1;
      const col  = Math.floor(slot / 7);
      const row  = slot % 7;
      const dt   = new Date(y, m - 1, d);
      const dk   = toYMD(dt);
      const isFuture = dt > today;
      const count    = isFuture ? 0 : (dayCounts.get(dk) ?? 0);
      weeks[col][row] = { day: d, count, level: isFuture ? 0 : getLevel(count), dk, isFuture };
    }

    const monthSessions = [...dayCounts.entries()]
      .filter(([k]) => k.startsWith(selectedYM))
      .reduce((s, [,v]) => s + v, 0);

    return { weeks, monthSessions };
  }, [selectedYM, dayCounts, today]);

  const pastMonths = availableMonths.filter(m => m !== curYM);
  const isCur = selectedYM === curYM;
  const selM  = parseInt(selectedYM.split("-")[1]) - 1;
  const selY  = selectedYM.split("-")[0];

  const wrapper = noBorder
    ? "flex flex-col gap-4 p-5 h-full"
    : "border border-border rounded bg-card p-6 flex flex-col gap-4";

  return (
    <div className={wrapper}>

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays size={14} className="text-muted-foreground" />
          <span className="eyebrow">Typing Activity</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-xs font-mono">
            <Flame size={12} className={currentStreak > 0 ? "text-orange-500" : "text-muted-foreground"} />
            <span className="font-bold tabular-nums">{currentStreak}</span>
            <span className="text-muted-foreground">day streak</span>
          </div>
          <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
            <Zap size={11} />
            <span className="font-semibold text-foreground tabular-nums">{longestStreak}</span>
            <span>best</span>
          </div>
          <span className="text-xs font-mono text-muted-foreground hidden sm:inline">
            <span className="text-foreground font-semibold">{totalActiveDays}</span> active days
          </span>
        </div>
      </div>

      {/* ── Month selector row ───────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-mono font-semibold">{monthFull(selectedYM)}</span>
          <span className="text-xs font-mono text-muted-foreground">
            {monthSessions} session{monthSessions !== 1 ? "s" : ""}
          </span>
        </div>

        {pastMonths.length > 0 && (
          <div className="relative" ref={ddRef}>
            <button
              onClick={() => setOpen(v => !v)}
              className={cn(
                "flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-mono transition-colors",
                open ? "border-foreground text-foreground" : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
              )}
            >
              {isCur ? "History" : `${MONTHS_SHORT[selM]} ${selY}`}
              <ChevronDown size={10} className={cn("transition-transform duration-150", open && "rotate-180")} />
            </button>

            {open && (
              <div className="absolute right-0 top-full mt-1 z-30 bg-card border border-border rounded shadow-md py-0.5 min-w-[130px] animate-fade-up">
                <button
                  onClick={() => { setSelectedYM(curYM); setOpen(false); }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-[11px] font-mono transition-colors",
                    isCur ? "text-foreground bg-foreground/5" : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {MONTHS_SHORT[today.getMonth()]} {today.getFullYear()}
                  <span className="ml-1 opacity-40 text-[9px]">current</span>
                </button>
                <div className="h-px bg-border/50 mx-2 my-0.5" />
                {pastMonths.map(m => (
                  <button
                    key={m}
                    onClick={() => { setSelectedYM(m); setOpen(false); }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-[11px] font-mono transition-colors",
                      selectedYM === m ? "text-foreground bg-foreground/5" : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    {monthFull(m)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Heatmap grid ─────────────────────────────────────────── */}
      <div className="overflow-x-auto">
        {/* minHeight forces the container to always be 7 rows tall so the
            absolute day-label gutter doesn't collapse the grid */}
        <div
          className="inline-flex gap-0"
          style={{
            paddingLeft: DAY_W + "px",
            position: "relative",
            minHeight: 7 * CELL + 6 * GAP + "px",
          }}
        >
          {/* Day labels (absolute, left side) */}
          <div
            className="absolute left-0 top-0 flex flex-col"
            style={{ width: DAY_W + "px", gap: GAP + "px" }}
          >
            {DAY_LABELS.map((d, i) => (
              <div
                key={i}
                className="flex items-center justify-end pr-1 text-[9px] font-mono text-muted-foreground"
                style={{ height: CELL + "px" }}
              >
                {/* Show only Mon, Wed, Fri */}
                {(i === 1 || i === 3 || i === 5) ? d : ""}
              </div>
            ))}
          </div>

          {/* Week columns — align-items: start so empty leading cells don't stretch */}
          <div className="flex items-start" style={{ gap: GAP + "px" }}>
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col" style={{ gap: GAP + "px" }}>
                {week.map((cell, di) => {
                  if (!cell.day) {
                    return <div key={di} style={{ width: CELL + "px", height: CELL + "px" }} />;
                  }
                  const label = cell.isFuture
                    ? ""
                    : `${cell.dk} · ${cell.count === 0 ? "no sessions" : `${cell.count} session${cell.count !== 1 ? "s" : ""}` }`;
                  return (
                    <div
                      key={di}
                      className={cn(
                        "rounded-[2px] transition-all duration-75 cursor-default",
                        cell.isFuture
                          ? "border border-border/20 pointer-events-none"
                          : cn(LEVEL_STYLE[cell.level], "hover:ring-1 hover:ring-foreground/40 hover:scale-110")
                      )}
                      style={{ width: CELL + "px", height: CELL + "px" }}
                      onMouseEnter={e => label && setTip({ label, x: e.clientX, y: e.clientY })}
                      onMouseMove={e  => label && setTip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
                      onMouseLeave={() => setTip(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Legend ───────────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-1 text-[9px] font-mono text-muted-foreground">
        <span>Less</span>
        {([0,1,2,3,4] as Level[]).map(l => (
          <div key={l} className={cn("rounded-[2px]", LEVEL_STYLE[l])} style={{ width: CELL + "px", height: CELL + "px" }} />
        ))}
        <span>More</span>
      </div>

      {tip && <Tip {...tip} />}
    </div>
  );
}
