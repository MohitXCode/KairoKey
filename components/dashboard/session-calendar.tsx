"use client";

import React, { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

// ── helpers ──────────────────────────────────────────────────────────────────
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
] as const;

function startOf(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function fmtShort(d: Date | null) {
  if (!d) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ── props ─────────────────────────────────────────────────────────────────────
export interface DateRange {
  from: Date | null;
  to: Date | null;
}

interface SessionCalendarProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

// ── Component ─────────────────────────────────────────────────────────────────
export function SessionCalendar({ value, onChange }: SessionCalendarProps) {
  const today = startOf(new Date());
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    const d = value.from ?? today;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  // "selecting" tracks if we've set the start but not the end yet
  const [selecting, setSelecting] = useState<Date | null>(null);
  // hover for range preview
  const [hovered, setHovered] = useState<Date | null>(null);

  // grid of days for the current month view
  const days = (() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  })();

  const prevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const nextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));

  const handleDayClick = (day: Date) => {
    if (!selecting) {
      // First click → set range start
      setSelecting(day);
      onChange({ from: day, to: null });
    } else {
      // Second click → finalize range
      const [from, to] = day < selecting
        ? [day, selecting]
        : [selecting, day];
      onChange({ from, to });
      setSelecting(null);
      setOpen(false);
    }
  };

  const inRange = (day: Date) => {
    const from = value.from;
    const to = selecting ? hovered : value.to;
    if (!from || !to) return false;
    const [lo, hi] = from <= to ? [from, to] : [to, from];
    return day > lo && day < hi;
  };

  const isStart = (day: Date) =>
    !!(value.from && startOf(day).getTime() === startOf(value.from).getTime());
  const isEnd = (day: Date) => {
    const end = selecting ? hovered : value.to;
    return !!(end && startOf(day).getTime() === startOf(end).getTime());
  };
  const isToday = (day: Date) => day.getTime() === today.getTime();

  const hasFilter = !!(value.from || value.to);

  const clearFilter = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange({ from: null, to: null });
    setSelecting(null);
  };

  const label = value.from
    ? value.to
      ? `${fmtShort(value.from)} – ${fmtShort(value.to)}`
      : `From ${fmtShort(value.from)}`
    : "Filter by date";

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id="session-date-filter"
          aria-label="Filter sessions by date"
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono transition-colors border",
            hasFilter
              ? "border-foreground bg-foreground text-background"
              : "border-border text-muted-foreground hover:border-muted-foreground"
          )}
        >
          <CalendarDays size={11} />
          <span className="max-w-[160px] truncate">{label}</span>
          {hasFilter && (
            <span
              role="button"
              tabIndex={0}
              onClick={clearFilter}
              onKeyDown={(e) => e.key === "Enter" && clearFilter(e as any)}
              className="ml-0.5 opacity-70 hover:opacity-100"
              aria-label="Clear date filter"
            >
              <X size={10} />
            </span>
          )}
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          align="end"
          className="z-50 rounded border border-border bg-card shadow-lg p-4 w-[280px] outline-none"
          onInteractOutside={() => { setSelecting(null); setOpen(false); }}
        >
          {/* Month navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={prevMonth}
              aria-label="Previous month"
              className="p-1 rounded hover:bg-accent/40 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-xs font-mono font-semibold">
              {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
            </span>
            <button
              onClick={nextMonth}
              aria-label="Next month"
              className="p-1 rounded hover:bg-accent/40 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-[10px] font-mono text-muted-foreground py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-y-0.5">
            {days.map((day, i) => {
              if (!day) return <div key={`empty-${i}`} />;
              const start = isStart(day);
              const end = isEnd(day);
              const range = inRange(day);
              const todayDay = isToday(day);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => handleDayClick(startOf(day))}
                  onMouseEnter={() => selecting && setHovered(startOf(day))}
                  onMouseLeave={() => setHovered(null)}
                  className={cn(
                    "relative h-8 w-full text-xs font-mono transition-colors rounded",
                    // range fill
                    range && "bg-foreground/10",
                    // round only the edges of range
                    start && "rounded-r-none",
                    end && "rounded-l-none",
                    // selected endpoints
                    (start || end) && "bg-foreground text-background font-semibold",
                    // today ring
                    todayDay && !(start || end) && "ring-1 ring-foreground/30",
                    // default
                    !(start || end) && "hover:bg-accent/40 text-foreground"
                  )}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>

          {/* Hint */}
          <p className="text-[10px] text-muted-foreground font-mono mt-3 text-center">
            {selecting ? "Click an end date" : "Click a start date"}
          </p>

          {/* Clear */}
          {hasFilter && (
            <button
              onClick={clearFilter}
              className="mt-2 w-full text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors py-1 border border-border/50 rounded hover:border-border"
            >
              Clear filter
            </button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
