"use client";

/**
 * FingerHeatmap — anatomical two-hand SVG diagram.
 *
 * Renders all 10 fingers colored by latency (speed) and error rate
 * for a single session or aggregated across multiple sessions.
 *
 * Props:
 *  - fingerLatency: Record<FingerCode, FingerStats>  (from SessionResult or API)
 *  - title?: string
 *  - subtitle?: string
 *  - compact?: boolean  (smaller layout for inline use)
 */

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS } from "@/lib/typing/finger-map";
import type { FingerStats } from "@/lib/typing/keystroke-engine";

/* ─── Color helpers ─────────────────────────────────────────── */
function latencyToHeat(avgMs: number, errorRate: number): {
  fill: string;
  stroke: string;
  glow: string;
  label: string;
} {
  // Weighted score: latency is primary, error boosts heat
  const errBoost = errorRate * 120;
  const score = avgMs + errBoost;

  if (avgMs === 0) return { fill: "#1a1a2e", stroke: "#333", glow: "none",       label: "No data" };
  if (score < 130)  return { fill: "#0d2d1a", stroke: "#22c55e", glow: "#22c55e", label: "Fast" };
  if (score < 200)  return { fill: "#1a2d12", stroke: "#84cc16", glow: "#84cc16", label: "Good" };
  if (score < 300)  return { fill: "#2d2800", stroke: "#eab308", glow: "#eab308", label: "Fair" };
  if (score < 420)  return { fill: "#2d1500", stroke: "#f97316", glow: "#f97316", label: "Slow" };
  return              { fill: "#2d0a0a", stroke: "#ef4444", glow: "#ef4444",       label: "Weak" };
}

/* ─── Finger positions on the SVG canvas ───────────────────── */
// Left hand: fingers curving naturally, right hand mirrored
// ViewBox: 0 0 440 200
interface FingerPos {
  x: number;
  y: number;
  rx: number;
  ry: number;
  label: string;
  side: "left" | "right";
}

const FINGER_POSITIONS: Record<FingerCode, FingerPos> = {
  // ── Left hand ──────────────────────────────────────────
  lp: { x: 22,  y: 68,  rx: 14, ry: 48, label: "Pinky",  side: "left"  },
  lr: { x: 48,  y: 48,  rx: 14, ry: 52, label: "Ring",   side: "left"  },
  lm: { x: 74,  y: 38,  rx: 14, ry: 56, label: "Middle", side: "left"  },
  li: { x: 100, y: 45,  rx: 14, ry: 52, label: "Index",  side: "left"  },
  lt: { x: 110, y: 130, rx: 20, ry: 14, label: "Thumb",  side: "left"  },
  // ── Right hand ─────────────────────────────────────────
  rt: { x: 330, y: 130, rx: 20, ry: 14, label: "Thumb",  side: "right" },
  ri: { x: 340, y: 45,  rx: 14, ry: 52, label: "Index",  side: "right" },
  rm: { x: 366, y: 38,  rx: 14, ry: 56, label: "Middle", side: "right" },
  rr: { x: 392, y: 48,  rx: 14, ry: 52, label: "Ring",   side: "right" },
  rp: { x: 418, y: 68,  rx: 14, ry: 48, label: "Pinky",  side: "right" },
};

/* ─── Palm shapes ───────────────────────────────────────────── */
const LEFT_PALM  = "M 16 115 Q 18 90 28 82 L 115 82 Q 130 82 135 100 L 135 155 Q 135 170 120 175 L 30 175 Q 14 170 14 155 Z";
const RIGHT_PALM = "M 305 100 Q 310 82 325 82 L 412 82 Q 422 90 424 115 L 424 155 Q 424 170 408 175 L 318 175 Q 303 170 305 155 Z";

/* ─── Single finger ellipse ─────────────────────────────────── */
function FingerEllipse({
  code,
  pos,
  stats,
  onHover,
  isHovered,
}: {
  code: FingerCode;
  pos: FingerPos;
  stats: FingerStats | undefined;
  onHover: (code: FingerCode | null) => void;
  isHovered: boolean;
}) {
  const heat = latencyToHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
  const hasData = !!stats && stats.count > 0;

  return (
    <g
      onMouseEnter={() => onHover(code)}
      onMouseLeave={() => onHover(null)}
      style={{ cursor: hasData ? "pointer" : "default" }}
    >
      {/* Glow ring when hovered */}
      {isHovered && hasData && (
        <ellipse
          cx={pos.x}
          cy={pos.y}
          rx={pos.rx + 5}
          ry={pos.ry + 5}
          fill="none"
          stroke={heat.stroke}
          strokeWidth={2}
          opacity={0.4}
          style={{ filter: `blur(3px)` }}
        />
      )}

      {/* Finger body */}
      <ellipse
        cx={pos.x}
        cy={pos.y}
        rx={pos.rx}
        ry={pos.ry}
        fill={hasData ? heat.fill : "#111"}
        stroke={hasData ? heat.stroke : "#2a2a2a"}
        strokeWidth={hasData ? 1.5 : 1}
        style={{
          filter: hasData && heat.glow !== "none"
            ? `drop-shadow(0 0 ${isHovered ? 8 : 4}px ${heat.glow}60)`
            : undefined,
          transition: "all 0.2s ease",
        }}
      />

      {/* Latency label inside finger */}
      {hasData && (
        <text
          x={pos.x}
          y={pos.y + (pos.ry > 20 ? -6 : 1)}
          textAnchor="middle"
          fontSize={pos.ry > 20 ? 9 : 8}
          fontFamily="monospace"
          fontWeight="600"
          fill={heat.stroke}
        >
          {stats!.avgMs > 0 ? `${Math.round(stats!.avgMs)}ms` : "—"}
        </text>
      )}
      {hasData && pos.ry > 20 && (
        <text
          x={pos.x}
          y={pos.y + 6}
          textAnchor="middle"
          fontSize={8}
          fontFamily="monospace"
          fill={heat.stroke}
          opacity={0.7}
        >
          {((1 - (stats?.errorRate ?? 0)) * 100).toFixed(0)}%
        </text>
      )}
    </g>
  );
}

/* ─── Legend ────────────────────────────────────────────────── */
function HeatLegend() {
  const items = [
    { label: "Fast",  avgMs: 100, errorRate: 0 },
    { label: "Good",  avgMs: 170, errorRate: 0 },
    { label: "Fair",  avgMs: 260, errorRate: 0 },
    { label: "Slow",  avgMs: 370, errorRate: 0 },
    { label: "Weak",  avgMs: 480, errorRate: 0 },
  ];
  return (
    <div className="flex items-center gap-2 flex-wrap justify-center">
      <span className="text-[10px] text-muted-foreground font-mono mr-1">Speed:</span>
      {items.map(({ label, avgMs, errorRate }) => {
        const heat = latencyToHeat(avgMs, errorRate);
        return (
          <div key={label} className="flex items-center gap-1">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ background: heat.fill, border: `1px solid ${heat.stroke}` }}
            />
            <span className="text-[10px] text-muted-foreground font-mono">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Tooltip panel ─────────────────────────────────────────── */
function FingerTooltip({
  code,
  stats,
}: {
  code: FingerCode;
  stats: FingerStats | undefined;
}) {
  const heat = latencyToHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
  const label = FINGER_LABELS[code];
  const topMistypes = stats
    ? Object.entries(stats.mistypes)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
    : [];

  return (
    <div className="border border-border rounded bg-card px-3 py-2.5 text-xs font-mono shadow-lg min-w-[160px]">
      <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-border">
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{ background: heat.stroke }}
        />
        <span className="font-semibold text-sm">{label}</span>
        <span
          className="ml-auto text-[10px] rounded px-1.5 py-0.5"
          style={{ background: heat.fill, color: heat.stroke, border: `1px solid ${heat.stroke}40` }}
        >
          {heat.label}
        </span>
      </div>
      {stats && stats.count > 0 ? (
        <div className="flex flex-col gap-1 text-muted-foreground">
          <span>Avg latency: <span className="text-foreground font-semibold">{Math.round(stats.avgMs)}ms</span></span>
          <span>Accuracy: <span className={cn(
            "font-semibold",
            stats.errorRate < 0.05 ? "text-emerald-400" :
            stats.errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
          )}>{((1 - stats.errorRate) * 100).toFixed(1)}%</span></span>
          <span>Keystrokes: <span className="text-foreground">{stats.count}</span></span>
          <span>Errors: <span className="text-red-400">{stats.errorCount}</span></span>
          {topMistypes.length > 0 && (
            <div className="mt-1 pt-1 border-t border-border">
              <span className="text-[10px] opacity-60">Top mistypes: </span>
              <span className="text-foreground">
                {topMistypes.map(([c]) => c === " " ? "⎵" : c).join(" ")}
              </span>
            </div>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground text-[10px]">No data for this finger</span>
      )}
    </div>
  );
}

/* ─── Main export: FingerHeatmap ────────────────────────────── */
export function FingerHeatmap({
  fingerLatency,
  title = "Finger Heatmap",
  subtitle,
  compact = false,
}: {
  fingerLatency: Record<string, FingerStats>;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const [hoveredFinger, setHoveredFinger] = useState<FingerCode | null>(null);

  const hasAnyData = Object.values(fingerLatency).some((s) => s.count > 0);

  // Find worst finger (highest score) for highlight
  const worstFinger = hasAnyData
    ? (Object.entries(fingerLatency) as [FingerCode, FingerStats][])
        .filter(([, s]) => s.count > 0)
        .sort(([, a], [, b]) => (b.avgMs + b.errorRate * 120) - (a.avgMs + a.errorRate * 120))[0]?.[0]
    : null;

  const tooltipStats = hoveredFinger ? fingerLatency[hoveredFinger] : undefined;

  return (
    <div className={cn("border border-border rounded bg-card flex flex-col gap-4", compact ? "p-4" : "p-5")}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              {title}
            </span>
            {worstFinger && (
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                style={{
                  color: latencyToHeat(
                    fingerLatency[worstFinger]?.avgMs ?? 0,
                    fingerLatency[worstFinger]?.errorRate ?? 0
                  ).stroke,
                  borderColor: latencyToHeat(
                    fingerLatency[worstFinger]?.avgMs ?? 0,
                    fingerLatency[worstFinger]?.errorRate ?? 0
                  ).stroke + "40",
                  background: latencyToHeat(
                    fingerLatency[worstFinger]?.avgMs ?? 0,
                    fingerLatency[worstFinger]?.errorRate ?? 0
                  ).fill,
                }}
              >
                ↓ {FINGER_LABELS[worstFinger]}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Live tooltip */}
        {hoveredFinger && (
          <div className="shrink-0">
            <FingerTooltip code={hoveredFinger} stats={tooltipStats} />
          </div>
        )}
      </div>

      {/* SVG diagram */}
      {!hasAnyData ? (
        <div className="flex items-center justify-center py-8 text-xs text-muted-foreground font-mono">
          Complete a session to see finger data
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 440 190"
            width="100%"
            style={{ maxWidth: compact ? 380 : 440, display: "block", margin: "0 auto" }}
            aria-label="Two-hand finger heatmap"
          >
            {/* ── Left palm ── */}
            <path d={LEFT_PALM} fill="#111" stroke="#222" strokeWidth={1} />

            {/* ── Right palm ── */}
            <path d={RIGHT_PALM} fill="#111" stroke="#222" strokeWidth={1} />

            {/* ── Left hand label ── */}
            <text x={75} y={186} textAnchor="middle" fontSize={8} fontFamily="monospace" fill="#444">
              LEFT
            </text>

            {/* ── Right hand label ── */}
            <text x={365} y={186} textAnchor="middle" fontSize={8} fontFamily="monospace" fill="#444">
              RIGHT
            </text>

            {/* ── Fingers ── */}
            {(Object.entries(FINGER_POSITIONS) as [FingerCode, FingerPos][]).map(([code, pos]) => (
              <FingerEllipse
                key={code}
                code={code}
                pos={pos}
                stats={fingerLatency[code]}
                onHover={setHoveredFinger}
                isHovered={hoveredFinger === code}
              />
            ))}

            {/* ── Wrist connector ── */}
            <line x1="75" y1="175" x2="75" y2="190" stroke="#222" strokeWidth={20} strokeLinecap="round" />
            <line x1="365" y1="175" x2="365" y2="190" stroke="#222" strokeWidth={20} strokeLinecap="round" />
          </svg>
        </div>
      )}

      <HeatLegend />

      {/* Hover hint */}
      {hasAnyData && !hoveredFinger && (
        <p className="text-[10px] text-muted-foreground/50 font-mono text-center">
          Hover a finger for details
        </p>
      )}
    </div>
  );
}
