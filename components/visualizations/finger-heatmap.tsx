"use client";

/**
 * FingerHeatmap — premium anatomical two-hand SVG diagram.
 *
 * Renders 10 properly-shaped fingers with:
 *  - Semicircle fingertips + straight sides + flat base
 *  - Knuckle joint lines at each phalanx boundary
 *  - Heat-mapped gradient fills (Fast → Weak)
 *  - Glow bloom on active fingers
 *  - Animated hover focus
 *  - Stat chips below each hand
 */

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS } from "@/lib/typing/finger-map";
import type { FingerStats } from "@/lib/typing/keystroke-engine";

/* ─── Heat color scale ──────────────────────────────────────── */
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

/* ─── Finger path: semi-circle tip + flat base ──────────────── */
function fingerPath(x: number, yBase: number, w: number, h: number): string {
  const r = w / 2;
  const yTip = yBase - h;
  return `M ${x} ${yBase} L ${x} ${yTip + r} A ${r} ${r} 0 0 1 ${x + w} ${yTip + r} L ${x + w} ${yBase} Z`;
}

/* ─── Finger specs ───────────────────────────────────────────── */
const Y_BASE = 148; // y-coordinate where main fingers terminate

interface FingerSpec {
  code: FingerCode;
  x: number; w: number; h: number;
  yBase?: number;
  thumb?: { deg: number; cx: number; cy: number };
}

// Left hand: L→R order = pinky, ring, middle, index (thumb rotated separately)
const LEFT_SPECS: FingerSpec[] = [
  { code: "lp", x: 4,   w: 26, h: 72  },
  { code: "lr", x: 34,  w: 28, h: 88  },
  { code: "lm", x: 66,  w: 30, h: 97  },
  { code: "li", x: 100, w: 28, h: 82  },
  { code: "lt", x: 116, w: 24, h: 58, yBase: 176,
    thumb: { deg: -36, cx: 128, cy: 162 } },
];

// Right hand: L→R order = thumb (rotated), index, middle, ring, pinky
const RIGHT_SPECS: FingerSpec[] = [
  { code: "rt", x: 0,   w: 24, h: 58, yBase: 176,
    thumb: { deg: 36, cx: 12, cy: 162 } },
  { code: "ri", x: 12,  w: 28, h: 82  },
  { code: "rm", x: 44,  w: 30, h: 97  },
  { code: "rr", x: 78,  w: 28, h: 88  },
  { code: "rp", x: 110, w: 26, h: 72  },
];

/* ─── Single hand SVG ────────────────────────────────────────── */
function HandSVG({
  specs,
  side,
  data,
  hovered,
  onHover,
}: {
  specs: FingerSpec[];
  side: "left" | "right";
  data: Record<string, FingerStats | undefined>;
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
        {/* Warm gradient for palm */}
        <linearGradient id={`palm-${side}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1e25" />
          <stop offset="100%" stopColor="#141418" />
        </linearGradient>
      </defs>

      {/* ── Palm ── */}
      <rect
        x={palmX} y={Y_BASE}
        width={palmW} height={30}
        rx={6}
        fill={`url(#palm-${side})`}
        stroke="#252530"
        strokeWidth={1.2}
      />
      {/* Wrist connector */}
      <rect
        x={palmX + palmW * 0.22}
        y={Y_BASE + 30}
        width={palmW * 0.56}
        height={14}
        rx={4}
        fill="#121215"
        stroke="#1e1e26"
        strokeWidth={1}
      />
      {/* Palm knuckle ridge */}
      <line
        x1={palmX + 6} y1={Y_BASE + 8}
        x2={palmR - 6}  y2={Y_BASE + 8}
        stroke="#ffffff"
        strokeWidth={0.6}
        opacity={0.07}
      />

      {/* ── Fingers ── */}
      {specs.map((spec) => {
        const stats = data[spec.code];
        const hasData = !!stats && stats.count > 0;
        const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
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
          <g
            key={spec.code}
            {...wrapAttrs}
            style={{ cursor: "pointer" }}
            onMouseEnter={() => onHover(spec.code)}
            onMouseLeave={() => onHover(null)}
          >
            {/* Outer glow bloom (hovered only) */}
            {isHov && hasData && (
              <path
                d={path}
                fill={heat.glow}
                opacity={0.18}
                style={{ filter: "blur(10px)" }}
              />
            )}

            {/* Finger body */}
            <path
              d={path}
              fill={hasData ? heat.fill : "#0f0f13"}
              stroke={hasData ? heat.stroke : "#252529"}
              strokeWidth={hasData ? (isHov ? 2.2 : 1.6) : 1}
              style={{
                transition: "opacity 0.15s, stroke-width 0.12s",
                opacity: hovered && !isHov ? 0.42 : 1,
              }}
            />

            {/* Knuckle joint lines */}
            {hasData && (
              <>
                <line
                  x1={spec.x + jPad} y1={j1}
                  x2={spec.x + spec.w - jPad} y2={j1}
                  stroke="#fff" strokeWidth={0.8} opacity={0.10}
                />
                <line
                  x1={spec.x + jPad} y1={j2}
                  x2={spec.x + spec.w - jPad} y2={j2}
                  stroke="#fff" strokeWidth={0.8} opacity={0.10}
                />
              </>
            )}

            {/* Fingertip shine highlight */}
            {hasData && (
              <ellipse
                cx={cx}
                cy={yTip + spec.w * 0.28}
                rx={spec.w * 0.22}
                ry={spec.w * 0.14}
                fill="white"
                opacity={isHov ? 0.22 : 0.10}
                style={{ transition: "opacity 0.15s" }}
              />
            )}

            {/* Latency label (only for tall-enough fingers) */}
            {hasData && spec.h >= 80 && (
              <text
                x={cx}
                y={yTip + spec.h * 0.52 + 4}
                textAnchor="middle"
                fontSize={8.5}
                fontFamily="monospace"
                fontWeight="600"
                fill={heat.stroke}
                opacity={isHov ? 1 : 0.8}
                style={{ transition: "opacity 0.15s", userSelect: "none" }}
              >
                {Math.round(stats!.avgMs)}ms
              </text>
            )}

            {/* Accuracy dot for wide fingers */}
            {hasData && spec.h >= 80 && (
              <text
                x={cx}
                y={yTip + spec.h * 0.52 + 15}
                textAnchor="middle"
                fontSize={7}
                fontFamily="monospace"
                fill={heat.stroke}
                opacity={0.55}
                style={{ userSelect: "none" }}
              >
                {((1 - (stats?.errorRate ?? 0)) * 100).toFixed(0)}%
              </text>
            )}
          </g>
        );
      })}

      {/* Hand label */}
      <text
        x={palmX + palmW / 2}
        y={192}
        textAnchor="middle"
        fontSize={8}
        fontFamily="monospace"
        fill="#333340"
        style={{ userSelect: "none" }}
      >
        {side.toUpperCase()}
      </text>
    </svg>
  );
}

/* ─── Stat chip row ──────────────────────────────────────────── */
function StatRow({
  specs,
  data,
  hovered,
  onHover,
  align,
}: {
  specs: FingerSpec[];
  data: Record<string, FingerStats | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
  align: "left" | "right";
}) {
  const fingers = specs.filter((s) => !s.thumb);
  const orderedFingers = align === "right" ? [...fingers].reverse() : fingers;

  return (
    <div
      className={cn(
        "flex gap-1.5",
        align === "right" ? "flex-row-reverse" : "flex-row"
      )}
    >
      {orderedFingers.map((spec) => {
        const stats = data[spec.code];
        const hasData = !!stats && stats.count > 0;
        const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
        const isHov = hovered === spec.code;
        return (
          <div
            key={spec.code}
            className={cn(
              "flex flex-col items-center rounded px-1.5 py-1 border transition-all cursor-default",
              "min-w-[38px]",
            )}
            style={{
              borderColor: isHov && hasData ? heat.stroke : "#252530",
              background: isHov && hasData ? heat.fill : "#0f0f13",
              boxShadow: isHov && hasData ? `0 0 12px ${heat.glow}40` : "none",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={() => onHover(spec.code)}
            onMouseLeave={() => onHover(null)}
          >
            <span
              className="font-mono font-semibold tabular-nums leading-none"
              style={{
                fontSize: 10,
                color: hasData ? heat.stroke : "#333",
              }}
            >
              {hasData ? `${Math.round(stats!.avgMs)}` : "—"}
            </span>
            <span className="text-[8px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[spec.code].replace("L. ", "").replace("R. ", "").slice(0, 3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Tooltip ────────────────────────────────────────────────── */
function FingerTooltip({ code, stats }: { code: FingerCode; stats: FingerStats | undefined }) {
  const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
  const topMistypes = stats
    ? Object.entries(stats.mistypes ?? {})
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
    : [];

  return (
    <div
      className="border rounded px-3 py-2.5 text-xs font-mono shadow-xl min-w-[180px] max-w-[220px]"
      style={{
        borderColor: heat.stroke + "60",
        background: heat.fill,
        boxShadow: `0 0 24px ${heat.glow}30`,
      }}
    >
      <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-white/10">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ background: heat.stroke }}
        />
        <span className="font-semibold text-sm" style={{ color: heat.stroke }}>
          {FINGER_LABELS[code]}
        </span>
        <span
          className="ml-auto text-[9px] px-1.5 py-0.5 rounded"
          style={{ border: `1px solid ${heat.stroke}40`, color: heat.stroke }}
        >
          {heat.label}
        </span>
      </div>

      {stats && stats.count > 0 ? (
        <div className="flex flex-col gap-1 text-muted-foreground">
          <div className="flex justify-between">
            <span>Avg latency</span>
            <span className="font-semibold" style={{ color: heat.stroke }}>
              {Math.round(stats.avgMs)}ms
            </span>
          </div>
          <div className="flex justify-between">
            <span>Accuracy</span>
            <span className={cn(
              "font-semibold",
              stats.errorRate < 0.05 ? "text-emerald-400" :
              stats.errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
            )}>
              {((1 - stats.errorRate) * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span>Keystrokes</span>
            <span className="text-foreground">{stats.count.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Errors</span>
            <span className="text-red-400">{stats.errorCount}</span>
          </div>
          {topMistypes.length > 0 && (
            <div className="mt-1 pt-1 border-t border-white/10">
              <span className="text-[9px] opacity-50">Top mistypes: </span>
              <span className="text-foreground font-semibold tracking-widest">
                {topMistypes.map(([c]) => c === " " ? "⎵" : c).join("  ")}
              </span>
            </div>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground/50 text-[10px]">No data for this session</span>
      )}
    </div>
  );
}

/* ─── Legend ─────────────────────────────────────────────────── */
function HeatLegend() {
  const tiers = [
    { label: "Fast",  ms: 80  },
    { label: "Good",  ms: 155 },
    { label: "Fair",  ms: 240 },
    { label: "Slow",  ms: 350 },
    { label: "Weak",  ms: 500 },
  ];
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-widest mr-1">
        Speed
      </span>
      {tiers.map(({ label, ms }) => {
        const h = getHeat(ms, 0);
        return (
          <div key={label} className="flex items-center gap-1.5">
            <div
              className="w-3 h-3 rounded-sm border"
              style={{ background: h.fill, borderColor: h.stroke + "80" }}
            />
            <span className="text-[9px] font-mono text-muted-foreground/60">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Main export ─────────────────────────────────────────────── */
export function FingerHeatmap({
  fingerLatency,
  title = "Finger Heatmap",
  subtitle,
}: {
  fingerLatency: Record<string, FingerStats>;
  title?: string;
  subtitle?: string;
}) {
  const [hovered, setHovered] = useState<FingerCode | null>(null);

  const hasData = Object.values(fingerLatency).some((s) => s?.count > 0);

  const worstFinger = hasData
    ? (Object.entries(fingerLatency) as [FingerCode, FingerStats][])
        .filter(([, s]) => s?.count > 0)
        .sort(([, a], [, b]) => (b.avgMs + b.errorRate * 160) - (a.avgMs + a.errorRate * 160))[0]?.[0]
    : null;

  const dataForSpec = (specs: FingerSpec[]) =>
    Object.fromEntries(specs.map((s) => [s.code, fingerLatency[s.code]]));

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
              {title}
            </span>
            {worstFinger && (
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                style={{
                  color: getHeat(fingerLatency[worstFinger]?.avgMs ?? 0, fingerLatency[worstFinger]?.errorRate ?? 0).stroke,
                  borderColor: getHeat(fingerLatency[worstFinger]?.avgMs ?? 0, fingerLatency[worstFinger]?.errorRate ?? 0).stroke + "40",
                  background: getHeat(fingerLatency[worstFinger]?.avgMs ?? 0, fingerLatency[worstFinger]?.errorRate ?? 0).fill,
                }}
              >
                ↓ {FINGER_LABELS[worstFinger]}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[9px] font-mono text-muted-foreground/40 mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Live tooltip on hover */}
        {hovered && (
          <FingerTooltip code={hovered} stats={fingerLatency[hovered]} />
        )}
      </div>

      {!hasData ? (
        <div className="flex items-center justify-center py-10 text-xs text-muted-foreground/40 font-mono">
          Complete a session to see finger diagnostics
        </div>
      ) : (
        <>
          {/* ── Two-hand SVG diagram ── */}
          <div className="flex items-end justify-center gap-10">
            <div className="flex flex-col items-center gap-2">
              <HandSVG
                specs={LEFT_SPECS}
                side="left"
                data={dataForSpec(LEFT_SPECS)}
                hovered={hovered}
                onHover={setHovered}
              />
              <StatRow
                specs={LEFT_SPECS}
                data={dataForSpec(LEFT_SPECS)}
                hovered={hovered}
                onHover={setHovered}
                align="left"
              />
            </div>
            <div className="flex flex-col items-center gap-2">
              <HandSVG
                specs={RIGHT_SPECS}
                side="right"
                data={dataForSpec(RIGHT_SPECS)}
                hovered={hovered}
                onHover={setHovered}
              />
              <StatRow
                specs={RIGHT_SPECS}
                data={dataForSpec(RIGHT_SPECS)}
                hovered={hovered}
                onHover={setHovered}
                align="right"
              />
            </div>
          </div>

          {/* Legend + hint */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <HeatLegend />
            {!hovered && (
              <span className="text-[9px] font-mono text-muted-foreground/30">
                hover a finger for details
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
