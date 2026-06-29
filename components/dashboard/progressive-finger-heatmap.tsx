"use client";

/**
 * ProgressiveFingerHeatmap — Dashboard component
 *
 * Shows the same premium two-hand SVG diagram using aggregated
 * data from last 30 sessions, plus an "Early vs Recent" growth
 * comparison tab showing per-finger improvement trends.
 */

import React, { useEffect, useState, useCallback } from "react";
import { Loader2, RefreshCw, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS, ALL_FINGERS } from "@/lib/typing/finger-map";

/* ─── Types ──────────────────────────────────────────────────── */
interface FingerData {
  avgMs: number; errorRate: number; count: number;
  errorCount: number; mistypes?: Record<string, number>;
}
interface ApiResponse {
  current: Record<string, FingerData>;
  early:   Record<string, FingerData>;
  recent:  Record<string, FingerData>;
  sessionCount: number;
}

/* ─── Heat color ─────────────────────────────────────────────── */
interface HeatColor { fill: string; stroke: string; glow: string; label: string }

function getHeat(avgMs: number, errorRate: number): HeatColor {
  const score = avgMs + errorRate * 160;
  if (!avgMs)      return { fill: "#0f0f13", stroke: "#2c2c32", glow: "transparent", label: "—"    };
  if (score < 120) return { fill: "#0c4a6e", stroke: "#7dd3fc", glow: "#38bdf8",    label: "Fast"  };
  if (score < 190) return { fill: "#052e16", stroke: "#4ade80", glow: "#22c55e",    label: "Good"  };
  if (score < 290) return { fill: "#451a03", stroke: "#fcd34d", glow: "#f59e0b",    label: "Fair"  };
  if (score < 400) return { fill: "#431407", stroke: "#fb923c", glow: "#f97316",    label: "Slow"  };
  return             { fill: "#3b0d0d", stroke: "#f87171", glow: "#ef4444",    label: "Weak"  };
}

/* ─── SVG helpers ────────────────────────────────────────────── */
function fingerPath(x: number, yBase: number, w: number, h: number): string {
  const r = w / 2;
  const yTip = yBase - h;
  return `M ${x} ${yBase} L ${x} ${yTip + r} A ${r} ${r} 0 0 1 ${x + w} ${yTip + r} L ${x + w} ${yBase} Z`;
}

const Y_BASE = 148;

interface FingerSpec { code: FingerCode; x: number; w: number; h: number; yBase?: number; thumb?: { deg: number; cx: number; cy: number } }

const LEFT_SPECS: FingerSpec[] = [
  { code: "lp", x: 4,   w: 26, h: 72  },
  { code: "lr", x: 34,  w: 28, h: 88  },
  { code: "lm", x: 66,  w: 30, h: 97  },
  { code: "li", x: 100, w: 28, h: 82  },
  { code: "lt", x: 116, w: 24, h: 58, yBase: 176, thumb: { deg: -36, cx: 128, cy: 162 } },
];
const RIGHT_SPECS: FingerSpec[] = [
  { code: "rt", x: 0,   w: 24, h: 58, yBase: 176, thumb: { deg: 36, cx: 12, cy: 162 } },
  { code: "ri", x: 12,  w: 28, h: 82  },
  { code: "rm", x: 44,  w: 30, h: 97  },
  { code: "rr", x: 78,  w: 28, h: 88  },
  { code: "rp", x: 110, w: 26, h: 72  },
];

/* ─── Finger SVG (one hand) ──────────────────────────────────── */
function HandSVG({
  specs, side, data, hovered, onHover,
}: {
  specs: FingerSpec[]; side: "left" | "right";
  data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
}) {
  const mainFingers = specs.filter((s) => !s.thumb);
  const palmX = Math.min(...mainFingers.map((s) => s.x));
  const palmR = Math.max(...mainFingers.map((s) => s.x + s.w));
  const palmW = palmR - palmX;

  return (
    <svg viewBox="0 0 140 195" width="140" height="195" aria-label={`${side} hand`}>
      <defs>
        <linearGradient id={`palmdash-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1e25" />
          <stop offset="100%" stopColor="#141418" />
        </linearGradient>
      </defs>

      {/* Palm */}
      <rect x={palmX} y={Y_BASE} width={palmW} height={30} rx={6}
        fill={`url(#palmdash-${side})`} stroke="#252530" strokeWidth={1.2} />
      <rect
        x={palmX + palmW * 0.22} y={Y_BASE + 30}
        width={palmW * 0.56} height={14} rx={4}
        fill="#121215" stroke="#1e1e26" strokeWidth={1}
      />
      <line x1={palmX + 6} y1={Y_BASE + 8} x2={palmR - 6} y2={Y_BASE + 8}
        stroke="#fff" strokeWidth={0.6} opacity={0.07} />

      {specs.map((spec) => {
        const d = data[spec.code];
        const hasData = !!d && d.count > 0;
        const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
        const isHov = hovered === spec.code;
        const yBase = spec.yBase ?? Y_BASE;
        const path = fingerPath(spec.x, yBase, spec.w, spec.h);
        const cx = spec.x + spec.w / 2;
        const yTip = yBase - spec.h;
        const j1 = yTip + spec.h * 0.33;
        const j2 = yTip + spec.h * 0.62;
        const jPad = 3;
        const wrapAttrs = spec.thumb
          ? { transform: `rotate(${spec.thumb.deg},${spec.thumb.cx},${spec.thumb.cy})` }
          : {};

        return (
          <g key={spec.code} {...wrapAttrs}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => onHover(spec.code)}
            onMouseLeave={() => onHover(null)}
          >
            {isHov && hasData && (
              <path d={path} fill={heat.glow} opacity={0.2}
                style={{ filter: "blur(10px)" }} />
            )}
            <path d={path}
              fill={hasData ? heat.fill : "#0f0f13"}
              stroke={hasData ? heat.stroke : "#252529"}
              strokeWidth={hasData ? (isHov ? 2.2 : 1.6) : 1}
              style={{
                transition: "opacity 0.15s, stroke-width 0.12s",
                opacity: hovered && !isHov ? 0.4 : 1,
              }}
            />
            {hasData && (
              <>
                <line x1={spec.x + jPad} y1={j1} x2={spec.x + spec.w - jPad} y2={j1}
                  stroke="#fff" strokeWidth={0.8} opacity={0.10} />
                <line x1={spec.x + jPad} y1={j2} x2={spec.x + spec.w - jPad} y2={j2}
                  stroke="#fff" strokeWidth={0.8} opacity={0.10} />
              </>
            )}
            {hasData && (
              <ellipse
                cx={cx} cy={yTip + spec.w * 0.28}
                rx={spec.w * 0.22} ry={spec.w * 0.14}
                fill="white" opacity={isHov ? 0.22 : 0.10}
                style={{ transition: "opacity 0.15s" }}
              />
            )}
            {hasData && spec.h >= 80 && (
              <>
                <text x={cx} y={yTip + spec.h * 0.50 + 4}
                  textAnchor="middle" fontSize={8.5}
                  fontFamily="monospace" fontWeight="600"
                  fill={heat.stroke} opacity={isHov ? 1 : 0.8}
                  style={{ userSelect: "none" }}
                >
                  {Math.round(d!.avgMs)}ms
                </text>
                <text x={cx} y={yTip + spec.h * 0.50 + 15}
                  textAnchor="middle" fontSize={7}
                  fontFamily="monospace" fill={heat.stroke} opacity={0.55}
                  style={{ userSelect: "none" }}
                >
                  {((1 - (d?.errorRate ?? 0)) * 100).toFixed(0)}%
                </text>
              </>
            )}
          </g>
        );
      })}

      <text x={palmX + palmW / 2} y={192}
        textAnchor="middle" fontSize={8}
        fontFamily="monospace" fill="#333340"
        style={{ userSelect: "none" }}
      >
        {side.toUpperCase()}
      </text>
    </svg>
  );
}

/* ─── Stat chips below each hand ─────────────────────────────── */
function StatRow({ specs, data, hovered, onHover, flip }: {
  specs: FingerSpec[]; data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
  flip?: boolean;
}) {
  const fingers = specs.filter((s) => !s.thumb);
  const ordered = flip ? [...fingers].reverse() : fingers;
  return (
    <div className={cn("flex gap-1", flip ? "flex-row-reverse" : "flex-row")}>
      {ordered.map((spec) => {
        const d = data[spec.code];
        const hasData = !!d && d.count > 0;
        const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
        const isHov = hovered === spec.code;
        return (
          <div
            key={spec.code}
            className="flex flex-col items-center rounded px-1.5 py-1 border min-w-[38px]"
            style={{
              borderColor: isHov && hasData ? heat.stroke : "#252530",
              background: isHov && hasData ? heat.fill : "#0f0f13",
              boxShadow: isHov && hasData ? `0 0 12px ${heat.glow}40` : "none",
              transition: "all 0.15s ease", cursor: "default",
            }}
            onMouseEnter={() => onHover(spec.code)}
            onMouseLeave={() => onHover(null)}
          >
            <span className="font-mono font-semibold tabular-nums leading-none"
              style={{ fontSize: 10, color: hasData ? heat.stroke : "#333" }}>
              {hasData ? Math.round(d!.avgMs) : "—"}
            </span>
            <span className="text-[8px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[spec.code].replace("L. ","").replace("R. ","").slice(0,3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Hover detail pill ──────────────────────────────────────── */
function DetailPill({ code, d }: { code: FingerCode; d: FingerData | undefined }) {
  const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
  if (!d || d.count === 0) return null;
  return (
    <div
      className="flex items-center gap-4 rounded-lg px-4 py-2.5 text-xs font-mono border flex-wrap"
      style={{ borderColor: heat.stroke + "40", background: heat.fill, boxShadow: `0 0 20px ${heat.glow}20` }}
    >
      <span className="font-semibold" style={{ color: heat.stroke }}>{FINGER_LABELS[code]}</span>
      <span className="text-muted-foreground">Avg: <span style={{ color: heat.stroke }}>{Math.round(d.avgMs)}ms</span></span>
      <span className="text-muted-foreground">Acc: <span className={cn(d.errorRate < 0.05 ? "text-emerald-400" : d.errorRate < 0.15 ? "text-yellow-400" : "text-red-400")}>
        {((1 - d.errorRate) * 100).toFixed(1)}%</span>
      </span>
      <span className="text-muted-foreground">Hits: <span className="text-foreground">{d.count.toLocaleString()}</span></span>
    </div>
  );
}

/* ─── Legend ─────────────────────────────────────────────────── */
function HeatLegend() {
  const tiers = [
    { label: "Fast", ms: 80 }, { label: "Good", ms: 155 },
    { label: "Fair", ms: 240 }, { label: "Slow", ms: 350 }, { label: "Weak", ms: 500 },
  ];
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-widest mr-1">Speed</span>
      {tiers.map(({ label, ms }) => {
        const h = getHeat(ms, 0);
        return (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm border" style={{ background: h.fill, borderColor: h.stroke + "80" }} />
            <span className="text-[9px] font-mono text-muted-foreground/50">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Growth bars (Early vs Recent) ─────────────────────────── */
function GrowthTab({
  early, recent, hovered, onHover,
}: {
  early: Record<string, FingerData>; recent: Record<string, FingerData>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
}) {
  const allMs = ALL_FINGERS.flatMap((f) => [early[f]?.avgMs ?? 0, recent[f]?.avgMs ?? 0]).filter(Boolean);
  const maxMs = Math.max(...allMs, 1);

  function deltaInfo(deltaMs: number) {
    if (Math.abs(deltaMs) < 10) return { color: "#6b7280", icon: <Minus size={10} />, label: `±${Math.abs(Math.round(deltaMs))}ms` };
    if (deltaMs < 0) return { color: "#4ade80", icon: <TrendingUp size={10} />, label: `−${Math.abs(Math.round(deltaMs))}ms` };
    return { color: "#f87171", icon: <TrendingDown size={10} />, label: `+${Math.round(deltaMs)}ms` };
  }

  const LEFT_ORDER:  FingerCode[] = ["lp", "lr", "lm", "li", "lt"];
  const RIGHT_ORDER: FingerCode[] = ["rt", "ri", "rm", "rr", "rp"];

  function Row({ code }: { code: FingerCode }) {
    const e = early[code]; const r = recent[code];
    if (!e && !r) return null;
    const earlyMs = e?.avgMs ?? 0;
    const recentMs = r?.avgMs ?? 0;
    const delta = deltaInfo(recentMs - earlyMs);
    const isHov = hovered === code;
    const heat = getHeat(recentMs, r?.errorRate ?? 0);

    return (
      <div
        className={cn(
          "flex items-center gap-2.5 px-2 py-1.5 rounded transition-colors cursor-default group",
          isHov && "bg-white/[0.03]"
        )}
        onMouseEnter={() => onHover(code)}
        onMouseLeave={() => onHover(null)}
      >
        <span className="font-mono text-[10px] text-muted-foreground/60 w-[70px] shrink-0">
          {FINGER_LABELS[code]}
        </span>

        <div className="flex-1 flex flex-col gap-0.5">
          {earlyMs > 0 && (
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-white/15"
                style={{ width: `${(earlyMs / maxMs) * 100}%`, transition: "width 0.7s ease" }} />
            </div>
          )}
          {recentMs > 0 && (
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full rounded-full"
                style={{
                  width: `${(recentMs / maxMs) * 100}%`,
                  background: heat.stroke,
                  boxShadow: isHov ? `0 0 6px ${heat.glow}80` : "none",
                  transition: "width 0.7s ease",
                }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-0.5 font-mono text-[10px] w-[64px] justify-end shrink-0"
          style={{ color: delta.color }}>
          {delta.icon}
          <span>{delta.label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap px-2">
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-1.5 rounded-full bg-white/15" />
          <span className="text-[9px] font-mono text-muted-foreground/50">Early sessions</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-2 rounded-full" style={{ background: "linear-gradient(90deg, #4ade80, #38bdf8)" }} />
          <span className="text-[9px] font-mono text-muted-foreground/50">Recent sessions</span>
        </div>
        <div className="ml-auto flex gap-3">
          <span className="text-[9px] font-mono text-emerald-400">↑ faster = green</span>
          <span className="text-[9px] font-mono text-red-400">↓ slower = red</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
        <div>
          <p className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/40 mb-1 px-2">Left Hand</p>
          {LEFT_ORDER.map((c) => <Row key={c} code={c} />)}
        </div>
        <div>
          <p className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/40 mb-1 px-2">Right Hand</p>
          {RIGHT_ORDER.map((c) => <Row key={c} code={c} />)}
        </div>
      </div>
    </div>
  );
}

/* ─── Main export ─────────────────────────────────────────────── */
export function ProgressiveFingerHeatmap() {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"heatmap" | "growth">("heatmap");
  const [hovered, setHovered] = useState<FingerCode | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/finger-heatmap");
      if (!res.ok) throw new Error("failed");
      setApiData(await res.json() as ApiResponse);
    } catch {
      setApiData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const hasData = !!apiData && apiData.sessionCount > 0;
  const hasGrowth = hasData &&
    Object.keys(apiData!.early).length > 0 &&
    Object.keys(apiData!.recent).length > 0;

  const worstFinger = hasData
    ? (Object.entries(apiData!.current) as [FingerCode, FingerData][])
        .filter(([, s]) => s.count > 0)
        .sort(([, a], [, b]) => (b.avgMs + b.errorRate * 160) - (a.avgMs + a.errorRate * 160))[0]?.[0]
    : null;

  const mostImproved = hasGrowth
    ? (ALL_FINGERS as FingerCode[])
        .filter((f) => apiData!.early[f] && apiData!.recent[f])
        .map((f) => ({ code: f, delta: apiData!.recent[f].avgMs - apiData!.early[f].avgMs }))
        .sort((a, b) => a.delta - b.delta)[0]
    : null;

  function dataForSpecs(specs: FingerSpec[]): Record<string, FingerData | undefined> {
    return Object.fromEntries(specs.map((s) => [s.code, apiData?.current[s.code]]));
  }

  return (
    <div
      className="border border-border rounded-lg p-5 flex flex-col gap-5"
      style={{ background: "#09090d" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/60">
              Finger Heatmap
            </span>
            {hasData && (
              <span className="text-[9px] font-mono text-muted-foreground/40">
                {apiData!.sessionCount} session{apiData!.sessionCount !== 1 ? "s" : ""}
              </span>
            )}
            {worstFinger && (
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                style={{
                  color: getHeat(apiData!.current[worstFinger]?.avgMs ?? 0, apiData!.current[worstFinger]?.errorRate ?? 0).stroke,
                  borderColor: getHeat(apiData!.current[worstFinger]?.avgMs ?? 0, apiData!.current[worstFinger]?.errorRate ?? 0).stroke + "40",
                  background: getHeat(apiData!.current[worstFinger]?.avgMs ?? 0, apiData!.current[worstFinger]?.errorRate ?? 0).fill,
                }}
              >
                ↓ {FINGER_LABELS[worstFinger]}
              </span>
            )}
            {mostImproved && mostImproved.delta < -5 && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                ↑ {FINGER_LABELS[mostImproved.code]}
              </span>
            )}
          </div>
          <p className="text-[9px] font-mono text-muted-foreground/35 mt-0.5">
            Aggregated across all sessions · hover a finger for details
          </p>
        </div>

        <button
          onClick={load} disabled={loading}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground/40 hover:text-muted-foreground transition-colors"
        >
          <RefreshCw size={10} className={loading ? "animate-spin" : ""} />
          <span className="text-[10px] font-mono">Refresh</span>
        </button>
      </div>

      {/* Tab bar */}
      {hasGrowth && (
        <div className="flex items-center gap-1 border-b border-white/5 pb-3">
          {[
            { id: "heatmap", label: "Heatmap" },
            { id: "growth",  label: "Early vs Recent" },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id as "heatmap" | "growth")}
              className={cn(
                "px-3 py-1 rounded text-xs font-mono transition-all border",
                tab === id
                  ? "border-white/20 bg-white/10 text-white"
                  : "border-transparent text-muted-foreground/50 hover:text-muted-foreground hover:bg-white/5"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 size={18} className="animate-spin text-muted-foreground/30" />
        </div>
      ) : !hasData ? (
        <div className="text-center py-10">
          <p className="text-xs text-muted-foreground/40 font-mono">
            Complete some sessions to see your finger heatmap.
          </p>
        </div>
      ) : tab === "heatmap" ? (
        <>
          {/* Two-hand diagram */}
          <div className="flex items-end justify-center gap-10 overflow-x-auto py-1">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG specs={LEFT_SPECS} side="left"
                data={dataForSpecs(LEFT_SPECS)} hovered={hovered} onHover={setHovered} />
              <StatRow specs={LEFT_SPECS} data={dataForSpecs(LEFT_SPECS)}
                hovered={hovered} onHover={setHovered} />
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG specs={RIGHT_SPECS} side="right"
                data={dataForSpecs(RIGHT_SPECS)} hovered={hovered} onHover={setHovered} />
              <StatRow specs={RIGHT_SPECS} data={dataForSpecs(RIGHT_SPECS)}
                hovered={hovered} onHover={setHovered} flip />
            </div>
          </div>

          {/* Hover detail */}
          {hovered && (
            <DetailPill code={hovered} d={apiData!.current[hovered]} />
          )}

          <div className="flex items-center justify-between gap-4">
            <HeatLegend />
            {!hovered && (
              <span className="text-[9px] font-mono text-muted-foreground/25">hover a finger</span>
            )}
          </div>
        </>
      ) : (
        <GrowthTab
          early={apiData!.early}
          recent={apiData!.recent}
          hovered={hovered}
          onHover={setHovered}
        />
      )}
    </div>
  );
}

/* ─── Detail pill (used in heatmap tab) ──────────────────────── */
function DetailPill({ code, d }: { code: FingerCode; d: FingerData | undefined }) {
  const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
  if (!d || d.count === 0) return null;
  return (
    <div
      className="flex items-center gap-4 rounded-lg px-4 py-2.5 text-xs font-mono border flex-wrap animate-in fade-in duration-150"
      style={{ borderColor: heat.stroke + "40", background: heat.fill, boxShadow: `0 0 20px ${heat.glow}15` }}
    >
      <span className="font-semibold" style={{ color: heat.stroke }}>{FINGER_LABELS[code]}</span>
      <span className="text-muted-foreground/60">
        Avg: <span style={{ color: heat.stroke }}>{Math.round(d.avgMs)}ms</span>
      </span>
      <span className="text-muted-foreground/60">
        Acc: <span className={cn(d.errorRate < 0.05 ? "text-emerald-400" : d.errorRate < 0.15 ? "text-yellow-400" : "text-red-400")}>
          {((1 - d.errorRate) * 100).toFixed(1)}%
        </span>
      </span>
      <span className="text-muted-foreground/60">
        Keystrokes: <span className="text-white/70">{d.count.toLocaleString()}</span>
      </span>
    </div>
  );
}
