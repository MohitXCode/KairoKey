"use client";

/**
 * ProgressiveFingerHeatmap — Dashboard component
 *
 * Shows all 10 fingers as a 2-hand SVG heatmap using aggregated
 * data from the last 30 sessions. Includes an "Early vs Recent"
 * growth comparison tab — greens show improvement, reds show
 * regression per finger.
 */

import React, { useEffect, useState, useCallback } from "react";
import { Loader2, RefreshCw, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS, ALL_FINGERS } from "@/lib/typing/finger-map";

/* ─── Types ────────────────────────────────────────────────── */
interface FingerData {
  avgMs: number;
  errorRate: number;
  count: number;
  errorCount: number;
  mistypes?: Record<string, number>;
}

interface ApiResponse {
  current: Record<string, FingerData>;
  early:   Record<string, FingerData>;
  recent:  Record<string, FingerData>;
  sessionCount: number;
}

/* ─── Color scale ───────────────────────────────────────────── */
function latencyToHeat(avgMs: number, errorRate: number) {
  const score = avgMs + errorRate * 120;
  if (avgMs === 0) return { fill: "#0d0d0d", stroke: "#2a2a2a", label: "—",    glow: "" };
  if (score < 130)  return { fill: "#0d2d1a", stroke: "#22c55e", label: "Fast", glow: "#22c55e" };
  if (score < 200)  return { fill: "#1a2d12", stroke: "#84cc16", label: "Good", glow: "#84cc16" };
  if (score < 300)  return { fill: "#2d2800", stroke: "#eab308", label: "Fair", glow: "#eab308" };
  if (score < 420)  return { fill: "#2d1500", stroke: "#f97316", label: "Slow", glow: "#f97316" };
  return              { fill: "#2d0a0a", stroke: "#ef4444", label: "Weak", glow: "#ef4444" };
}

/* ─── Finger SVG positions ──────────────────────────────────── */
interface FingerPos { x: number; y: number; rx: number; ry: number; side: "left" | "right" }

const FINGER_POSITIONS: Record<FingerCode, FingerPos> = {
  lp: { x: 22,  y: 68,  rx: 14, ry: 48, side: "left"  },
  lr: { x: 48,  y: 48,  rx: 14, ry: 52, side: "left"  },
  lm: { x: 74,  y: 38,  rx: 14, ry: 56, side: "left"  },
  li: { x: 100, y: 45,  rx: 14, ry: 52, side: "left"  },
  lt: { x: 110, y: 130, rx: 20, ry: 14, side: "left"  },
  rt: { x: 330, y: 130, rx: 20, ry: 14, side: "right" },
  ri: { x: 340, y: 45,  rx: 14, ry: 52, side: "right" },
  rm: { x: 366, y: 38,  rx: 14, ry: 56, side: "right" },
  rr: { x: 392, y: 48,  rx: 14, ry: 52, side: "right" },
  rp: { x: 418, y: 68,  rx: 14, ry: 48, side: "right" },
};

const LEFT_PALM  = "M 16 115 Q 18 90 28 82 L 115 82 Q 130 82 135 100 L 135 155 Q 135 170 120 175 L 30 175 Q 14 170 14 155 Z";
const RIGHT_PALM = "M 305 100 Q 310 82 325 82 L 412 82 Q 422 90 424 115 L 424 155 Q 424 170 408 175 L 318 175 Q 303 170 305 155 Z";

/* ─── Growth delta color ────────────────────────────────────── */
function deltaColor(deltaMs: number): { color: string; icon: React.ReactNode; label: string } {
  if (Math.abs(deltaMs) < 10) return { color: "#6b7280", icon: <Minus size={10} />, label: `±${Math.abs(Math.round(deltaMs))}ms` };
  if (deltaMs < 0) return { color: "#22c55e", icon: <TrendingUp size={10} />, label: `−${Math.abs(Math.round(deltaMs))}ms` }; // faster = green
  return { color: "#ef4444", icon: <TrendingDown size={10} />, label: `+${Math.round(deltaMs)}ms` }; // slower = red
}

/* ─── SVG Heatmap (current mode) ───────────────────────────── */
function HandsSVG({
  data,
  hoveredFinger,
  onHover,
}: {
  data: Record<string, FingerData>;
  hoveredFinger: FingerCode | null;
  onHover: (f: FingerCode | null) => void;
}) {
  return (
    <svg
      viewBox="0 0 440 190"
      width="100%"
      style={{ maxWidth: 440, display: "block", margin: "0 auto" }}
      aria-label="Finger performance heatmap"
    >
      <path d={LEFT_PALM}  fill="#111" stroke="#1e1e1e" strokeWidth={1} />
      <path d={RIGHT_PALM} fill="#111" stroke="#1e1e1e" strokeWidth={1} />

      <text x={75}  y={186} textAnchor="middle" fontSize={8} fontFamily="monospace" fill="#333">LEFT</text>
      <text x={365} y={186} textAnchor="middle" fontSize={8} fontFamily="monospace" fill="#333">RIGHT</text>

      {ALL_FINGERS.map((code) => {
        const pos = FINGER_POSITIONS[code];
        const stats = data[code];
        const hasData = !!stats && stats.count > 0;
        const heat = latencyToHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
        const isHovered = hoveredFinger === code;

        return (
          <g
            key={code}
            onMouseEnter={() => onHover(code)}
            onMouseLeave={() => onHover(null)}
            style={{ cursor: hasData ? "pointer" : "default" }}
          >
            {isHovered && hasData && (
              <ellipse cx={pos.x} cy={pos.y} rx={pos.rx + 6} ry={pos.ry + 6}
                fill="none" stroke={heat.stroke} strokeWidth={2} opacity={0.3}
                style={{ filter: "blur(4px)" }}
              />
            )}
            <ellipse
              cx={pos.x} cy={pos.y} rx={pos.rx} ry={pos.ry}
              fill={hasData ? heat.fill : "#0d0d0d"}
              stroke={hasData ? heat.stroke : "#1e1e1e"}
              strokeWidth={hasData ? (isHovered ? 2 : 1.5) : 1}
              style={{
                filter: hasData && heat.glow
                  ? `drop-shadow(0 0 ${isHovered ? 10 : 5}px ${heat.glow}50)`
                  : undefined,
                transition: "all 0.2s ease",
              }}
            />
            {hasData && (
              <>
                <text x={pos.x} y={pos.y + (pos.ry > 20 ? -6 : 1)}
                  textAnchor="middle" fontSize={pos.ry > 20 ? 9 : 8}
                  fontFamily="monospace" fontWeight="600" fill={heat.stroke}
                >
                  {Math.round(stats.avgMs)}ms
                </text>
                {pos.ry > 20 && (
                  <text x={pos.x} y={pos.y + 6} textAnchor="middle" fontSize={8}
                    fontFamily="monospace" fill={heat.stroke} opacity={0.7}
                  >
                    {((1 - stats.errorRate) * 100).toFixed(0)}%
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ─── Growth comparison bars (early vs recent per finger) ────── */
function GrowthBars({
  early,
  recent,
  hoveredFinger,
  onHover,
}: {
  early:  Record<string, FingerData>;
  recent: Record<string, FingerData>;
  hoveredFinger: FingerCode | null;
  onHover: (f: FingerCode | null) => void;
}) {
  // Max latency across all fingers for bar scale
  const allMs = ALL_FINGERS.flatMap((f) => [early[f]?.avgMs ?? 0, recent[f]?.avgMs ?? 0]).filter(Boolean);
  const maxMs = Math.max(...allMs, 1);

  // Left hand fingers + Right hand fingers in order
  const LEFT_ORDER:  FingerCode[] = ["lp", "lr", "lm", "li", "lt"];
  const RIGHT_ORDER: FingerCode[] = ["rt", "ri", "rm", "rr", "rp"];

  function FingerRow({ code }: { code: FingerCode }) {
    const e = early[code];
    const r = recent[code];
    if (!e && !r) return null;

    const earlyMs  = e?.avgMs ?? 0;
    const recentMs = r?.avgMs ?? 0;
    const deltaMs  = recentMs - earlyMs;  // negative = faster (improved)
    const delta    = deltaColor(deltaMs);
    const hasEarly  = earlyMs > 0;
    const hasRecent = recentMs > 0;
    const isHovered = hoveredFinger === code;

    return (
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 rounded transition-colors cursor-default",
          isHovered && "bg-muted/30"
        )}
        onMouseEnter={() => onHover(code)}
        onMouseLeave={() => onHover(null)}
      >
        {/* Finger label */}
        <span className="font-mono text-[10px] text-muted-foreground w-16 shrink-0">
          {FINGER_LABELS[code]}
        </span>

        {/* Dual bar: early (dimmer) + recent (bright) */}
        <div className="flex-1 flex flex-col gap-0.5">
          {/* Early bar */}
          {hasEarly && (
            <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden relative">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-muted-foreground/30"
                style={{ width: `${(earlyMs / maxMs) * 100}%`, transition: "width 0.8s ease" }}
              />
            </div>
          )}
          {/* Recent bar */}
          {hasRecent && (
            <div className="h-2 bg-muted/30 rounded-full overflow-hidden relative">
              <div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  width: `${(recentMs / maxMs) * 100}%`,
                  background: latencyToHeat(recentMs, r?.errorRate ?? 0).stroke,
                  boxShadow: `0 0 4px ${latencyToHeat(recentMs, r?.errorRate ?? 0).glow}60`,
                  transition: "width 0.8s ease",
                }}
              />
            </div>
          )}
        </div>

        {/* Delta badge */}
        <div
          className="flex items-center gap-0.5 font-mono text-[10px] shrink-0 w-16 justify-end"
          style={{ color: delta.color }}
        >
          {delta.icon}
          <span>{delta.label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-0">
      {/* Left hand */}
      <div>
        <p className="eyebrow text-[10px] mb-2 px-2">Left Hand</p>
        {LEFT_ORDER.map((code) => <FingerRow key={code} code={code} />)}
      </div>
      {/* Right hand */}
      <div>
        <p className="eyebrow text-[10px] mb-2 px-2">Right Hand</p>
        {RIGHT_ORDER.map((code) => <FingerRow key={code} code={code} />)}
      </div>
    </div>
  );
}

/* ─── Main export ───────────────────────────────────────────── */
export function ProgressiveFingerHeatmap() {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState<"heatmap" | "growth">("heatmap");
  const [hoveredFinger, setHoveredFinger] = useState<FingerCode | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/finger-heatmap");
      if (!res.ok) throw new Error("failed");
      const json = await res.json() as ApiResponse;
      setApiData(json);
    } catch {
      setApiData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const hasData = apiData && apiData.sessionCount > 0;
  const hasGrowthData = hasData &&
    Object.keys(apiData.early).length > 0 &&
    Object.keys(apiData.recent).length > 0;

  // Find worst finger for callout
  const worstFinger = hasData
    ? (Object.entries(apiData.current) as [FingerCode, FingerData][])
        .filter(([, s]) => s.count > 0)
        .sort(([, a], [, b]) => (b.avgMs + b.errorRate * 120) - (a.avgMs + a.errorRate * 120))[0]?.[0]
    : null;

  // Find most improved finger
  const mostImproved = hasGrowthData
    ? (ALL_FINGERS as FingerCode[])
        .filter((f) => apiData!.early[f] && apiData!.recent[f])
        .map((f) => ({
          code: f,
          delta: apiData!.recent[f].avgMs - apiData!.early[f].avgMs, // negative = improved
        }))
        .sort((a, b) => a.delta - b.delta)[0]
    : null;

  return (
    <div className="border border-border rounded bg-card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="eyebrow">Finger Heatmap</span>
            {hasData && (
              <span className="text-[10px] text-muted-foreground font-mono">
                {apiData.sessionCount} session{apiData.sessionCount !== 1 ? "s" : ""}
              </span>
            )}
            {worstFinger && (
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                style={{
                  color: latencyToHeat(apiData!.current[worstFinger]?.avgMs ?? 0, apiData!.current[worstFinger]?.errorRate ?? 0).stroke,
                  borderColor: latencyToHeat(apiData!.current[worstFinger]?.avgMs ?? 0, apiData!.current[worstFinger]?.errorRate ?? 0).stroke + "40",
                  background: latencyToHeat(apiData!.current[worstFinger]?.avgMs ?? 0, apiData!.current[worstFinger]?.errorRate ?? 0).fill,
                }}
              >
                ↓ weakest: {FINGER_LABELS[worstFinger]}
              </span>
            )}
            {mostImproved && mostImproved.delta < -5 && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                ↑ most improved: {FINGER_LABELS[mostImproved.code]}
              </span>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
            Aggregated across all sessions · hover a finger for details
          </p>
        </div>

        {/* Refresh */}
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Tab switcher */}
      {hasGrowthData && (
        <div className="flex items-center gap-1 border-b border-border pb-3">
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
                  ? "border-foreground bg-foreground text-background"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
        </div>
      ) : !hasData ? (
        <div className="text-center py-8">
          <p className="text-xs text-muted-foreground">Complete some sessions to see your finger heatmap.</p>
        </div>
      ) : tab === "heatmap" ? (
        <>
          <HandsSVG
            data={apiData.current}
            hoveredFinger={hoveredFinger}
            onHover={setHoveredFinger}
          />

          {/* Hover detail */}
          {hoveredFinger && apiData.current[hoveredFinger] && (
            <div className="border border-border rounded px-3 py-2 text-xs font-mono bg-muted/20 flex flex-wrap gap-4">
              <span className="font-semibold">{FINGER_LABELS[hoveredFinger]}</span>
              <span className="text-muted-foreground">
                Avg: <span className="text-foreground">{Math.round(apiData.current[hoveredFinger].avgMs)}ms</span>
              </span>
              <span className="text-muted-foreground">
                Accuracy: <span className={cn(
                  apiData.current[hoveredFinger].errorRate < 0.05 ? "text-emerald-400" :
                  apiData.current[hoveredFinger].errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
                )}>{((1 - apiData.current[hoveredFinger].errorRate) * 100).toFixed(1)}%</span>
              </span>
              <span className="text-muted-foreground">
                Keystrokes: <span className="text-foreground">{apiData.current[hoveredFinger].count.toLocaleString()}</span>
              </span>
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-muted-foreground font-mono mr-1">Speed:</span>
            {[
              { label: "Fast", ms: 100 }, { label: "Good", ms: 170 },
              { label: "Fair", ms: 260 }, { label: "Slow", ms: 370 }, { label: "Weak", ms: 480 },
            ].map(({ label, ms }) => {
              const heat = latencyToHeat(ms, 0);
              return (
                <div key={label} className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-sm" style={{ background: heat.fill, border: `1px solid ${heat.stroke}` }} />
                  <span className="text-[10px] text-muted-foreground font-mono">{label}</span>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Growth tab */
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-1.5 rounded-full bg-muted-foreground/30" />
              <span className="text-[10px] font-mono text-muted-foreground">Early sessions</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-2 rounded-full bg-emerald-400" />
              <span className="text-[10px] font-mono text-muted-foreground">Recent sessions</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 ml-auto">Green = faster ↑</span>
            <span className="text-[10px] font-mono text-red-400">Red = slower ↓</span>
          </div>

          <GrowthBars
            early={apiData.early}
            recent={apiData.recent}
            hoveredFinger={hoveredFinger}
            onHover={setHoveredFinger}
          />
        </div>
      )}
    </div>
  );
}
