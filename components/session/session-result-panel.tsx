"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import { RotateCcw, Brain, Loader2, Zap, Target, Clock, Hash, TrendingUp, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SessionResult } from "@/lib/typing/keystroke-engine";
import type { TypingMode } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { FingerHeatmap } from "@/components/visualizations/finger-heatmap";

interface SessionResultPanelProps {
  result: SessionResult;
  mode: TypingMode;
  onRetry: () => void;
}

// ── Animated counter hook ─────────────────────────────────────
function useCountUp(target: number, duration = 1200, delay = 0) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const timeout = setTimeout(() => {
      const start = performance.now();
      const tick = (now: number) => {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * target * 10) / 10);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
    return () => clearTimeout(timeout);
  }, [target, duration, delay]);
  return value;
}

// ── Circular progress ring ────────────────────────────────────
function RingProgress({
  value,
  max = 100,
  size = 120,
  stroke = 8,
  color,
  label,
  sublabel,
  delay = 0,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  color: string;
  label: string;
  sublabel: string;
  delay?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const start = performance.now();
      const target = value / max;
      const tick = (now: number) => {
        const elapsed = now - start;
        const p = Math.min(elapsed / 1000, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setProgress(eased * target);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
    return () => clearTimeout(timeout);
  }, [value, max, delay]);

  const offset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-muted/50"
          />
          {/* Progress */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              filter: `drop-shadow(0 0 6px ${color}80)`,
              transition: "none",
            }}
          />
        </svg>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono font-bold text-xl tabular-nums leading-none">{label}</span>
          <span className="text-[10px] text-muted-foreground font-mono mt-0.5">{sublabel}</span>
        </div>
      </div>
    </div>
  );
}

// ── Animated bar ──────────────────────────────────────────────
function AnimatedBar({
  label,
  avgMs,
  errorRate,
  maxMs,
  delay,
  color,
}: {
  label: string;
  avgMs: number;
  errorRate: number;
  maxMs: number;
  delay: number;
  color: string;
}) {
  const [width, setWidth] = useState(0);
  const pct = Math.min((avgMs / maxMs) * 100, 100);

  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), delay);
    return () => clearTimeout(t);
  }, [pct, delay]);

  return (
    <div className="flex items-center gap-3 group">
      <span className="font-mono text-xs text-muted-foreground w-24 capitalize shrink-0">{label}</span>
      <div className="flex-1 relative h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${width}%`,
            background: color,
            boxShadow: `0 0 8px ${color}60`,
          }}
        />
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="font-mono text-xs tabular-nums w-14 text-right">{Math.round(avgMs)}ms</span>
        <span
          className="font-mono text-[10px] tabular-nums w-10 text-right rounded px-1 py-0.5"
          style={{
            background: errorRate > 0.3 ? "#ff444420" : errorRate > 0.1 ? "#f59e0b20" : "#22c55e20",
            color: errorRate > 0.3 ? "#ff4444" : errorRate > 0.1 ? "#f59e0b" : "#22c55e",
          }}
        >
          {(errorRate * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  );
}

// ── WPM timeline — ResizeObserver-based, perfect fit ────────────
function WPMTimeline({ keystrokeLog }: { keystrokeLog: SessionResult["keystrokeLog"] }) {
  // ── Data bucketing ──────────────────────────────────────────────
  const points = useMemo(() => {
    if (keystrokeLog.length < 5) return [];
    const BUCKET = 5000; // 5-second windows
    const map = new Map<number, number>(); // bucket index → keystroke count

    for (const k of keystrokeLog) {
      const b = Math.floor(k.timestamp / BUCKET);
      map.set(b, (map.get(b) ?? 0) + 1);
    }

    return [...map.entries()]
      .sort(([a], [b]) => a - b)
      .map(([b, count]) => ({
        // WPM = (chars typed) / (bucket duration in minutes) / 5
        wpm: Math.round((count * 60000) / (BUCKET * 5)),
        timeMs: b * BUCKET,
      }))
      .filter((p) => p.wpm > 0);
  }, [keystrokeLog]);

  // ── Real container width via ResizeObserver ─────────────────────
  const wrapRef = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(0);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCw(e.contentRect.width));
    ro.observe(el);
    setCw(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  // ── Animation + hover ───────────────────────────────────────────
  const [revealed, setRevealed] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), 300);
    return () => clearTimeout(t);
  }, []);

  if (points.length < 2) return null;

  // ── Layout constants (real pixels) ─────────────────────────────
  const CHART_H = 150;                   // visible chart height
  const Y_AXIS_W = 36;                   // left column for y labels
  const X_AXIS_H = 20;                   // bottom strip for x labels
  const PAD_TOP = 24;                  // room above curve for peak badge
  const PAD_RIGHT = 8;
  const TOTAL_H = PAD_TOP + CHART_H + X_AXIS_H;
  const W = cw;                          // full container width
  const chartL = Y_AXIS_W;              // chart area left x
  const chartW = W - chartL - PAD_RIGHT;// chart area width
  const chartT = PAD_TOP;               // chart area top y

  // ── Stats ───────────────────────────────────────────────────────
  const maxWpm = Math.max(...points.map((p) => p.wpm));
  const minWpm = Math.max(0, Math.min(...points.map((p) => p.wpm)) - 4);
  const avgWpm = Math.round(points.reduce((s, p) => s + p.wpm, 0) / points.length);
  const peakIdx = points.reduce((b, p, i) => (p.wpm > points[b].wpm ? i : b), 0);
  const range = Math.max(maxWpm - minWpm, 1);

  // ── Coordinate helpers ──────────────────────────────────────────
  const tx = (i: number) => chartL + (i / (points.length - 1)) * chartW;
  const ty = (wpm: number) => chartT + CHART_H - ((wpm - minWpm) / range) * CHART_H;

  // ── Smooth cubic bezier path ────────────────────────────────────
  const coords = points.map((p, i) => ({ x: tx(i), y: ty(p.wpm) }));
  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const dx = (coords[i + 1].x - coords[i].x) * 0.4;
    linePath += ` C ${coords[i].x + dx} ${coords[i].y}, ${coords[i + 1].x - dx} ${coords[i + 1].y}, ${coords[i + 1].x} ${coords[i + 1].y}`;
  }
  const fillPath = `${linePath} L ${coords[coords.length - 1].x} ${chartT + CHART_H} L ${coords[0].x} ${chartT + CHART_H} Z`;
  const pathLen = chartW * 2.5;
  const avgY = ty(avgWpm);

  // ── Y ticks ─────────────────────────────────────────────────────
  const yTicks = [maxWpm, avgWpm, minWpm].filter(
    (v, i, a) => !isNaN(v) && a.indexOf(v) === i
  );

  // ── X ticks ─────────────────────────────────────────────────────
  const xTicks = [0, Math.floor((points.length - 1) / 2), points.length - 1];

  // ── Mouse handler ────────────────────────────────────────────────
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.max(0, Math.min(points.length - 1,
      Math.round(((px - chartL) / chartW) * (points.length - 1))
    ));
    setHoverIdx(i);
  };

  // ── Peak badge geometry ─────────────────────────────────────────
  const pkX = coords[peakIdx].x;
  const pkY = coords[peakIdx].y;
  const badgeW = 48, badgeH = 16;
  const badgeX = Math.min(Math.max(pkX - badgeW / 2, chartL), chartL + chartW - badgeW);
  const badgeY = Math.max(2, pkY - badgeH - 6);

  // Don't render until we have real width
  if (W === 0) return <div ref={wrapRef} style={{ height: TOTAL_H }} />;

  return (
    <div style={{ animation: "fade-up-stat 0.6s ease-out 550ms both" }}>
      {/* ── Header ── */}
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp size={13} className="text-muted-foreground" />
        <span className="eyebrow">WPM Over Time</span>
        <div className="ml-auto flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <svg width="18" height="10" style={{ flexShrink: 0 }}>
              <line x1="0" y1="5" x2="18" y2="5" stroke="var(--warning-border)" strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
            <span className="text-[10px] font-mono text-muted-foreground">avg {avgWpm} wpm</span>
          </div>
          <div className="flex items-center gap-1.5">
            <svg width="18" height="10" style={{ flexShrink: 0 }}>
              <line x1="0" y1="5" x2="18" y2="5" stroke="var(--foreground)" strokeWidth="1.5" opacity={0.6} />
            </svg>
            <span className="text-[10px] font-mono text-muted-foreground">speed</span>
          </div>
        </div>
      </div>

      {/* ── Chart container ── */}
      <div
        ref={wrapRef}
        className="relative border border-border rounded-xl overflow-hidden bg-card"
        style={{ height: TOTAL_H }}
      >
        <svg
          width={W}
          height={TOTAL_H}
          style={{ display: "block", position: "absolute", inset: 0 }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="wpm-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--foreground)" stopOpacity="0.09" />
              <stop offset="100%" stopColor="var(--foreground)" stopOpacity="0" />
            </linearGradient>
            <clipPath id="wpm-clip">
              <rect x={chartL} y={chartT} width={chartW} height={CHART_H} />
            </clipPath>
          </defs>

          {/* ── Y axis label column background ── */}
          <rect x={0} y={0} width={Y_AXIS_W} height={TOTAL_H}
            fill="var(--muted)" opacity={0.35} />
          <line x1={Y_AXIS_W} y1={0} x2={Y_AXIS_W} y2={TOTAL_H}
            stroke="var(--border)" strokeWidth={1} />

          {/* ── Y axis labels + horizontal grid lines ── */}
          {yTicks.map((wpm) => {
            const gy = ty(wpm);
            return (
              <g key={wpm}>
                {/* Grid line across chart */}
                <line x1={chartL} y1={gy} x2={chartL + chartW} y2={gy}
                  stroke="var(--border)" strokeWidth={1} />
                {/* Label in left column */}
                <text
                  x={Y_AXIS_W - 5} y={gy + 3.5}
                  textAnchor="end" fontSize={9}
                  fill="var(--muted-foreground)"
                  fontFamily="monospace"
                >
                  {wpm}
                </text>
              </g>
            );
          })}

          {/* ── Avg dashed line ── */}
          <line x1={chartL} y1={avgY} x2={chartL + chartW} y2={avgY}
            stroke="var(--warning-border)" strokeWidth={1.2}
            strokeDasharray="5 4" opacity={0.7} />

          {/* ── X axis labels in bottom strip ── */}
          {xTicks.map((i) => (
            <text
              key={i}
              x={tx(i)}
              y={chartT + CHART_H + 14}
              textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
              fontSize={9}
              fill="var(--muted-foreground)"
              fontFamily="monospace"
            >
              {Math.round(points[i].timeMs / 1000)}s
            </text>
          ))}

          {/* ── Clipped fill + line ── */}
          <g clipPath="url(#wpm-clip)">
            <path d={fillPath} fill="url(#wpm-grad)" />
            <path
              d={linePath}
              fill="none"
              stroke="var(--foreground)"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.82}
              style={{
                strokeDasharray: pathLen,
                strokeDashoffset: revealed ? 0 : pathLen,
                transition: "stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)",
              }}
            />
          </g>

          {/* ── Data dots ── */}
          {revealed && coords.map((c, i) => (
            <circle key={i} cx={c.x} cy={c.y} r={2.2}
              fill="var(--card)" stroke="var(--foreground)"
              strokeWidth={1.2} opacity={0.75} />
          ))}

          {/* ── Peak badge ── */}
          {revealed && (
            <g>
              <line x1={pkX} y1={pkY} x2={pkX} y2={chartT + CHART_H}
                stroke="var(--muted-foreground)" strokeWidth={0.8}
                strokeDasharray="2 3" opacity={0.3} />
              <rect x={badgeX} y={badgeY} width={badgeW} height={badgeH} rx={4}
                fill="var(--card)" stroke="var(--border)" strokeWidth={1} />
              <text x={badgeX + badgeW / 2} y={badgeY + 11}
                textAnchor="middle" fontSize={8.5}
                fill="var(--foreground)" fontFamily="monospace" fontWeight="600">
                ▲ {maxWpm}
              </text>
            </g>
          )}

          {/* ── Hover crosshair ── */}
          {hoverIdx !== null && (
            <g>
              <line
                x1={coords[hoverIdx].x} y1={chartT}
                x2={coords[hoverIdx].x} y2={chartT + CHART_H}
                stroke="var(--muted-foreground)" strokeWidth={1}
                strokeDasharray="2 3" opacity={0.3}
              />
              <circle cx={coords[hoverIdx].x} cy={coords[hoverIdx].y}
                r={4.5} fill="var(--card)" stroke="var(--foreground)"
                strokeWidth={1.4} opacity={0.9} />
            </g>
          )}
        </svg>

        {/* ── Hover tooltip (HTML so text stays crisp) ── */}
        {hoverIdx !== null && (
          <div
            className="absolute pointer-events-none z-20 bg-card border border-border rounded-lg px-2.5 py-1.5 shadow-sm"
            style={{
              left: coords[hoverIdx].x,
              top: coords[hoverIdx].y,
              transform: coords[hoverIdx].x > W * 0.72
                ? "translate(calc(-100% - 8px), -50%)"
                : "translate(10px, -50%)",
            }}
          >
            <div className="font-mono font-semibold text-sm text-foreground leading-none">
              {points[hoverIdx].wpm} WPM
            </div>
            <div className="font-mono text-[10px] text-muted-foreground mt-0.5">
              {Math.round(points[hoverIdx].timeMs / 1000)}s
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Performance grade ─────────────────────────────────────────
function getGrade(wpm: number, accuracy: number): { grade: string; color: string; glow: string; label: string } {
  const score = wpm * (accuracy / 100);
  if (score >= 80 && accuracy >= 97) return { grade: "S", color: "#fbbf24", glow: "#fbbf2440", label: "Elite" };
  if (score >= 60 && accuracy >= 95) return { grade: "A", color: "#22c55e", glow: "#22c55e40", label: "Excellent" };
  if (score >= 40 && accuracy >= 90) return { grade: "B", color: "#6366f1", glow: "#6366f140", label: "Great" };
  if (score >= 25 && accuracy >= 85) return { grade: "C", color: "#f59e0b", glow: "#f59e0b40", label: "Good" };
  return { grade: "D", color: "#ef4444", glow: "#ef444440", label: "Keep Practicing" };
}

// ── Main component ────────────────────────────────────────────
export function SessionResultPanel({ result, mode, onRetry }: SessionResultPanelProps) {
  const [coachVerdict, setCoachVerdict] = useState<string | null>(null);
  const [coachLoading, setCoachLoading] = useState(true);
  const [visible, setVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const wpmCount = useCountUp(result.wpm, 1400, 200);
  const grade = getGrade(result.wpm, result.accuracy);

  // Entry animation
  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  // Fetch AI coach verdict
  useEffect(() => {
    const fetchCoach = async () => {
      try {
        const res = await fetch("/api/coach-summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            wpm: result.wpm,
            accuracy: result.accuracy,
            category_latency: result.categoryLatency,
            finger_latency: result.fingerLatency,
            duration_ms: result.durationMs,
          }),
        });
        if (res.ok) {
          const data = await res.json() as { verdict: string };
          setCoachVerdict(data.verdict);
        }
      } catch {
        setCoachVerdict(null);
      } finally {
        setCoachLoading(false);
      }
    };
    fetchCoach();
  }, [result]);

  const categoryEntries = Object.entries(result.categoryLatency)
    .filter(([, s]) => s.count > 0)
    .sort((a, b) => b[1].avgMs - a[1].avgMs);

  const maxMs = Math.max(...categoryEntries.map(([, s]) => s.avgMs), 1);

  const CATEGORY_COLORS = [
    "linear-gradient(90deg, #ef4444, #f97316)",
    "linear-gradient(90deg, #f59e0b, #eab308)",
    "linear-gradient(90deg, #6366f1, #8b5cf6)",
    "linear-gradient(90deg, #06b6d4, #3b82f6)",
    "linear-gradient(90deg, #22c55e, #10b981)",
  ];

  const accuracyColor =
    result.accuracy >= 98 ? "#22c55e"
      : result.accuracy >= 92 ? "#f59e0b"
        : "#ef4444";

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col gap-8 transition-all duration-700",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      )}
      style={{ transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)" }}
    >
      {/* ── Hero header ─────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-1">Session Complete</p>
          <div className="flex items-end gap-3">
            <span
              className="font-display tabular-nums leading-none"
              style={{ fontSize: "clamp(3rem, 8vw, 5rem)", fontVariantNumeric: "tabular-nums" }}
            >
              {wpmCount.toFixed(wpmCount === Math.round(wpmCount) ? 0 : 1)}
            </span>
            <span className="text-2xl text-muted-foreground font-mono mb-2">WPM</span>
          </div>
        </div>

        {/* Grade badge — minimalist, design-DNA aligned */}
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="w-12 h-12 rounded flex items-center justify-center font-mono font-bold text-2xl"
            style={{
              color: grade.color,
              border: `1px solid ${grade.color}`,
              background: "hsl(var(--card))",
            }}
          >
            {grade.grade}
          </div>
          <span
            className="text-[10px] font-mono uppercase tracking-widest"
            style={{ color: grade.color }}
          >
            {grade.label}
          </span>
        </div>
      </div>

      {/* ── Ring stats row ───────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border border-border rounded-xl bg-card p-6">
        <RingProgress
          value={result.wpm}
          max={150}
          size={110}
          color="#6366f1"
          label={`${Math.round(result.wpm)}`}
          sublabel="NET WPM"
          delay={100}
        />
        <RingProgress
          value={result.accuracy}
          max={100}
          size={110}
          color={accuracyColor}
          label={`${result.accuracy.toFixed(0)}%`}
          sublabel="ACC"
          delay={250}
        />
        <RingProgress
          value={Math.round(result.durationMs / 1000)}
          max={300}
          size={110}
          color="#f59e0b"
          label={`${Math.round(result.durationMs / 1000)}s`}
          sublabel="TIME"
          delay={400}
        />
        <RingProgress
          value={result.charCount}
          max={500}
          size={110}
          color="#22c55e"
          label={`${result.charCount}`}
          sublabel="CHARS"
          delay={550}
        />
      </div>

      {/* ── Pace breakdown: start / middle / end ─────────────── */}
      {(() => {
        const { start, middle, end } = result.segmentWpm;
        const segments = [
          { label: "Start", wpm: start,  icon: "▶" },
          { label: "Middle", wpm: middle, icon: "◆" },
          { label: "End",   wpm: end,    icon: "■" },
        ];
        const peak = Math.max(start, middle, end);
        const trendColor = (wpm: number, prev: number | null) => {
          if (prev === null) return "#6366f1";
          if (wpm > prev + 2)  return "#22c55e";
          if (wpm < prev - 2)  return "#ef4444";
          return "#f59e0b";
        };
        return (
          <div
            className="border border-border rounded-xl bg-card p-5"
            style={{ animation: "fade-up-stat 0.6s ease-out 200ms both" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={13} className="text-muted-foreground" />
              <span className="eyebrow">Pace Breakdown</span>
              <span className="ml-auto text-[10px] font-mono text-muted-foreground">
                overall {result.overallWpm} WPM
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {segments.map((seg, i) => {
                const prev = i === 0 ? null : segments[i - 1].wpm;
                const color = trendColor(seg.wpm, prev);
                const barPct = peak > 0 ? Math.round((seg.wpm / peak) * 100) : 0;
                const trend = prev === null ? null : seg.wpm > prev + 2 ? "↑" : seg.wpm < prev - 2 ? "↓" : "→";
                return (
                  <div key={seg.label} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                        {seg.icon} {seg.label}
                      </span>
                      {trend && (
                        <span className="text-xs font-mono font-bold" style={{ color }}>
                          {trend}
                        </span>
                      )}
                    </div>
                    <div className="font-mono font-bold text-xl tabular-nums" style={{ color }}>
                      {seg.wpm}
                      <span className="text-[10px] font-mono text-muted-foreground ml-1 font-normal">WPM</span>
                    </div>
                    {/* Mini bar */}
                    <div className="h-1 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${barPct}%`,
                          background: color,
                          boxShadow: `0 0 6px ${color}60`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ── Quick stat cards ─────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            icon: <Zap size={14} />,
            label: "Raw WPM",
            value: `${result.rawWpm} WPM`,
            sub: "before error penalty",
            color: "#6366f1",
          },
          {
            icon: <Target size={14} />,
            label: "Error Count",
            value: `${result.keystrokeLog.filter((k) => !k.correct).length}`,
            sub: "keystrokes",
            color: "#ef4444",
          },
          {
            icon: <Clock size={14} />,
            label: "Avg Latency",
            value: `${Math.round(
              result.keystrokeLog.reduce((a, k) => a + k.latencyMs, 0) /
              Math.max(result.keystrokeLog.length, 1)
            )}ms`,
            sub: "per key",
            color: "#f59e0b",
          },
          {
            icon: <Hash size={14} />,
            label: "Consistency",
            value: (() => {
              const latencies = result.keystrokeLog.map((k) => k.latencyMs).filter((l) => l > 0);
              if (latencies.length < 2) return "—";
              const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
              const variance = latencies.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / latencies.length;
              const cv = (Math.sqrt(variance) / avg) * 100;
              return cv < 30 ? "High" : cv < 60 ? "Medium" : "Low";
            })(),
            sub: "rhythm",
            color: "#22c55e",
          },
        ].map((stat, i) => (
          <div
            key={stat.label}
            className="border border-border rounded-lg p-4 bg-card flex flex-col gap-1 relative overflow-hidden"
            style={{
              animation: `fade-up-stat 0.5s ease-out ${i * 100 + 300}ms both`,
            }}
          >
            <div className="flex items-center gap-1.5" style={{ color: stat.color }}>
              {stat.icon}
              <span className="eyebrow" style={{ color: "inherit", opacity: 0.7 }}>{stat.label}</span>
            </div>
            <div className="font-mono font-bold text-xl tabular-nums">{stat.value}</div>
            <div className="text-[10px] text-muted-foreground font-mono">{stat.sub}</div>
            {/* Accent line */}
            <div
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ background: `linear-gradient(90deg, ${stat.color}, transparent)` }}
            />
          </div>
        ))}
      </div>

      {/* ── AI Coach ─────────────────────────────────────────── */}
      <div
        className="border border-border rounded-xl bg-card p-6 relative overflow-hidden"
        style={{ animation: "fade-up-stat 0.6s ease-out 500ms both" }}
      >
        {/* Subtle gradient glow behind coach text */}
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse 60% 60% at 50% 0%, #6366f120, transparent)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <Brain size={15} className="text-muted-foreground" />
            <span className="eyebrow">AI Coach Analysis</span>
            <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded border border-border text-muted-foreground">Groq</span>
          </div>
          {coachLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Loader2 size={13} className="animate-spin" />
              <span className="font-mono text-xs">Analyzing session...</span>
            </div>
          ) : coachVerdict ? (
            <p className="font-display text-xl leading-relaxed">{coachVerdict}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Coach unavailable — check your API configuration.</p>
          )}
        </div>
      </div>

      {/* ── WPM timeline ─────────────────────────────────────── */}
      <WPMTimeline keystrokeLog={result.keystrokeLog} />

      {/* ── Category latency ─────────────────────────────────── */}
      <div style={{ animation: "fade-up-stat 0.6s ease-out 600ms both" }}>
        <div className="flex items-center gap-2 mb-4">
          <Award size={13} className="text-muted-foreground" />
          <span className="eyebrow">Latency by Category</span>
        </div>
        <div className="border border-border rounded-xl bg-card p-5 flex flex-col gap-4">
          {categoryEntries.map(([cat, stats], i) => (
            <AnimatedBar
              key={cat}
              label={cat}
              avgMs={stats.avgMs}
              errorRate={stats.errorRate}
              maxMs={maxMs}
              delay={i * 120 + 400}
              color={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
            />
          ))}
        </div>
      </div>


      {/* ── Finger Heatmap ────────────────────────────────────── */}
      <div style={{ animation: "fade-up-stat 0.6s ease-out 700ms both" }}>
        <FingerHeatmap
          fingerLatency={result.fingerLatency as Record<string, import("@/lib/typing/keystroke-engine").FingerStats>}
          title="Finger Heatmap"
          subtitle="This session · hover a finger for details"
        />
      </div>

      {/* ── Slowest characters ───────────────────────────────── */}
      {result.costlyChars.length > 0 && (
        <div style={{ animation: "fade-up-stat 0.6s ease-out 800ms both" }}>
          <span className="eyebrow mb-4 block">Slowest Characters</span>
          <div className="flex flex-wrap gap-2">
            {result.costlyChars.slice(0, 12).map(({ char, avgMs }, i) => {
              const intensity = i / Math.max(result.costlyChars.slice(0, 12).length - 1, 1);
              const r = Math.round(200 + intensity * 55);
              const g = Math.round(100 - intensity * 80);
              const b = Math.round(50 - intensity * 30);
              return (
                <div
                  key={char}
                  className="group flex flex-col items-center gap-1 border border-border rounded-lg px-4 py-3 bg-card cursor-default hover:scale-105 transition-transform"
                  style={{
                    animation: `fade-up-stat 0.4s ease-out ${i * 50 + 900}ms both`,
                    boxShadow: `0 0 0 0 rgba(${r},${g},${b},0)`,
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 0 12px rgba(${r},${g},${b},0.4)`;
                    (e.currentTarget as HTMLElement).style.borderColor = `rgba(${r},${g},${b},0.6)`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.boxShadow = "";
                    (e.currentTarget as HTMLElement).style.borderColor = "";
                  }}
                >
                  <span
                    className="font-mono font-bold text-base"
                    style={{ color: `rgb(${r},${g},${b})` }}
                  >
                    {char === " " ? "⎵" : char === "\n" ? "↵" : char}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {Math.round(avgMs)}ms
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Actions ───────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          <RotateCcw size={13} />
          Try Again
        </Button>
        <DrillButton keystrokeLog={result.keystrokeLog} />
      </div>
    </div>
  );
}

// ── Drill weak keys button ────────────────────────────────────
function DrillButton({ keystrokeLog }: { keystrokeLog: SessionResult["keystrokeLog"] }) {
  const [loading, setLoading] = useState(false);

  // Compute top-5 weakest chars from keystroke log
  const weakKeys = React.useMemo(() => {
    const map: Record<string, { hits: number; misses: number }> = {};
    for (const k of keystrokeLog) {
      const c = k.char.toLowerCase();
      if (c.length !== 1 || c === " " || c === "\n") continue;
      if (!map[c]) map[c] = { hits: 0, misses: 0 };
      if (k.correct) map[c].hits++; else map[c].misses++;
    }
    return Object.entries(map)
      .filter(([, v]) => v.misses > 0)
      .sort(([, a], [, b]) => {
        const rateA = a.misses / (a.hits + a.misses);
        const rateB = b.misses / (b.hits + b.misses);
        return rateB - rateA;
      })
      .slice(0, 5)
      .map(([c]) => c);
  }, [keystrokeLog]);

  if (weakKeys.length === 0) return null;

  const handleDrill = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mistake-drill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weakKeys }),
      });
      const data = await res.json() as { text: string };
      if (data.text) {
        localStorage.setItem("kk-custom-text", data.text);
        window.location.href = "/test?mode=custom";
      }
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleDrill}
      disabled={loading}
      className="gap-2 border-amber-500/40 text-amber-500 hover:bg-amber-500/10 hover:text-amber-400"
    >
      {loading ? <Loader2 size={13} className="animate-spin" /> : <Zap size={13} />}
      Drill weak keys ({weakKeys.join(", ")})
    </Button>
  );
}
