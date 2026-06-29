"use client";

/**
 * FingerHeatmap — anatomical hand illustration styled to KairoKey's dark DNA.
 *
 * Fingers are drawn with organic bezier curves (tapered shaft, bulging knuckle,
 * semicircle tip) plus fingernail ellipses and horizontal knuckle crease marks.
 *
 * Heat coloring: dark-tinted fill + glowing stroke per tier.
 * Against the near-black card, only fingers WITH data glow — creating
 * a dramatic "infrared" readout effect.
 */

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS } from "@/lib/typing/finger-map";
import type { FingerStats } from "@/lib/typing/keystroke-engine";

/* ══════════════════════════════════════════════════════════════
   HEAT SCALE
══════════════════════════════════════════════════════════════ */
function getHeat(avgMs: number, errorRate: number) {
  const s = avgMs + errorRate * 160;
  if (!avgMs)   return { fill: "#13131a", stroke: "#252532", glow: "transparent", label: "—"    };
  if (s < 120)  return { fill: "#0c4a6e", stroke: "#38bdf8", glow: "#38bdf8",    label: "Fast"  };
  if (s < 190)  return { fill: "#052e16", stroke: "#4ade80", glow: "#22c55e",    label: "Good"  };
  if (s < 290)  return { fill: "#451a03", stroke: "#fcd34d", glow: "#f59e0b",    label: "Fair"  };
  if (s < 400)  return { fill: "#431407", stroke: "#fb923c", glow: "#f97316",    label: "Slow"  };
  return          { fill: "#3b0d0d", stroke: "#f87171", glow: "#ef4444",    label: "Weak"  };
}

/* ══════════════════════════════════════════════════════════════
   FINGER SHAPE — organic bezier, local coords (base 0,0 → tip 0,-h)
══════════════════════════════════════════════════════════════ */
function makeFingerPath(h: number, w: number): string {
  const hw = w / 2;
  const hk = hw * 1.07;   // knuckle bulge
  const ht = hw * 0.84;   // tip taper
  const r  = ht;           // semicircle tip radius
  return [
    `M ${-hw} 0`,
    `C ${-hw} ${-h*.14} ${-hk} ${-h*.28} ${-hk} ${-h*.47}`,
    `C ${-hk} ${-h*.65} ${-ht} ${-h*.72} ${-ht} ${-(h - r)}`,
    `A ${r} ${r} 0 0 1 ${ht} ${-(h - r)}`,
    `C ${ht} ${-h*.72} ${hk} ${-h*.65} ${hk} ${-h*.47}`,
    `C ${hk} ${-h*.28} ${hw} ${-h*.14} ${hw} 0`,
    `Z`,
  ].join(" ");
}

/* ══════════════════════════════════════════════════════════════
   SPECS — position / size / tilt for each finger
   tilt is clockwise rotation degrees (SVG convention)
   Thumb uses large tilt to point toward the palm corner.
══════════════════════════════════════════════════════════════ */
interface Spec { code: FingerCode; cx: number; by: number; h: number; w: number; tilt: number }

// ViewBox 0 0 160 220 — both hands identical viewbox
const LEFT: Spec[] = [
  { code: "lp", cx: 22,  by: 148, h: 74,  w: 17, tilt: -10  }, // pinky, tilts left
  { code: "lr", cx: 50,  by: 145, h: 92,  w: 21, tilt: -3   }, // ring
  { code: "lm", cx: 80,  by: 140, h: 102, w: 23, tilt:  2   }, // middle (tallest)
  { code: "li", cx: 109, by: 144, h: 88,  w: 21, tilt:  6   }, // index
  { code: "lt", cx: 128, by: 168, h: 50,  w: 24, tilt:  152 }, // thumb — angled lower-right
];
const RIGHT: Spec[] = [
  { code: "rt", cx: 32,  by: 168, h: 50,  w: 24, tilt:  208 }, // thumb — angled lower-left
  { code: "ri", cx: 51,  by: 144, h: 88,  w: 21, tilt: -6   },
  { code: "rm", cx: 80,  by: 140, h: 102, w: 23, tilt: -2   },
  { code: "rr", cx: 110, by: 145, h: 92,  w: 21, tilt:  3   },
  { code: "rp", cx: 138, by: 148, h: 74,  w: 17, tilt:  10  },
];

/* ══════════════════════════════════════════════════════════════
   PALM PATHS — traced to match the reference hand illustration.
   Wrist at bottom, webbing dips between finger bases at top.
   ViewBox: 0 0 160 220
══════════════════════════════════════════════════════════════ */
const L_PALM =
  "M 14 212 C 13 198 10 178 11 162 Q 12 152 12 148 Q 17 143 22 148 " +
  "Q 29 137 36 135 Q 43 133 50 145 " +
  "Q 58 132 65 129 Q 72 127 80 140 " +
  "Q 88 127 95 129 Q 102 131 109 144 " +
  "L 118 151 Q 126 156 128 168 L 132 186 C 133 196 132 207 130 212 " +
  "Q 72 222 14 212 Z";

const R_PALM =
  "M 146 212 C 147 198 150 178 149 162 Q 148 152 148 148 Q 143 143 138 148 " +
  "Q 131 137 124 135 Q 117 133 110 145 " +
  "Q 102 132 95 129 Q 88 127 80 140 " +
  "Q 72 127 65 129 Q 58 131 51 144 " +
  "L 42 151 Q 34 156 32 168 L 28 186 C 27 196 28 207 30 212 " +
  "Q 88 222 146 212 Z";

/* ══════════════════════════════════════════════════════════════
   FINGER ELEMENT — renders one finger with all anatomical details
══════════════════════════════════════════════════════════════ */
function FingerEl({
  spec, stats, isHov, anyHov, onHover,
}: {
  spec: Spec;
  stats: FingerStats | undefined;
  isHov: boolean;
  anyHov: boolean;
  onHover: (c: FingerCode | null) => void;
}) {
  const hasData = !!stats && stats.count > 0;
  const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
  const body = makeFingerPath(spec.h, spec.w);

  const hw   = spec.w / 2;
  const ht   = hw * 0.84;   // tip half-width
  const r    = ht;

  // Fingernail: ellipse just inside the rounded tip
  const nailCy = -(spec.h - r * 0.92);
  const nailRx = ht * 0.80;
  const nailRy = ht * 0.65;

  // Knuckle creases: two horizontal ellipses at 1st and 2nd phalanx junctions
  const k1y  = -(spec.h * 0.37);
  const k2y  = -(spec.h * 0.63);
  const kRx  = hw * 0.70;
  const kRy  = 2.4;

  return (
    <g
      transform={`translate(${spec.cx} ${spec.by}) rotate(${spec.tilt})`}
      onMouseEnter={() => onHover(spec.code)}
      onMouseLeave={() => onHover(null)}
      style={{ cursor: hasData ? "pointer" : "default" }}
    >
      {/* ── Glow bloom (hover only, avoids constant GPU cost) ── */}
      {isHov && hasData && (
        <path d={body} fill={heat.glow} opacity={0.22}
          style={{ filter: "blur(14px)" }} />
      )}

      {/* ── Finger body ── */}
      <path
        d={body}
        fill={hasData ? heat.fill : "#13131a"}
        stroke={hasData ? heat.stroke : "#222230"}
        strokeWidth={hasData ? (isHov ? 2.2 : 1.6) : 0.8}
        style={{
          transition: "opacity 0.15s, stroke-width 0.12s",
          opacity: anyHov && !isHov ? 0.32 : 1,
        }}
      />

      {/* ── Knuckle crease lines (two per finger, from ref image) ── */}
      {hasData && (
        <>
          <ellipse cx={0} cy={k1y} rx={kRx} ry={kRy}
            fill="none" stroke="white" strokeWidth={0.8} opacity={0.13} />
          <ellipse cx={0} cy={k2y} rx={kRx} ry={kRy}
            fill="none" stroke="white" strokeWidth={0.8} opacity={0.13} />
        </>
      )}

      {/* ── Fingernail ── */}
      {hasData && (
        <ellipse cx={0} cy={nailCy} rx={nailRx} ry={nailRy}
          fill="#0a0a12"
          stroke={heat.stroke}
          strokeWidth={1}
          opacity={0.82}
        />
      )}

      {/* ── Nail specular shine ── */}
      {hasData && (
        <ellipse
          cx={nailRx * -0.24} cy={nailCy - nailRy * 0.36}
          rx={nailRx * 0.30} ry={nailRy * 0.28}
          fill="white"
          opacity={isHov ? 0.26 : 0.10}
          style={{ transition: "opacity 0.15s" }}
        />
      )}

      {/* ── Latency + accuracy labels (only in tall fingers) ── */}
      {hasData && spec.h >= 80 && (
        <>
          <text
            x={0} y={-(spec.h * 0.50) + 5}
            textAnchor="middle"
            fontSize={8.5} fontFamily="monospace" fontWeight="600"
            fill={heat.stroke}
            opacity={isHov ? 1 : 0.78}
            style={{ userSelect: "none", transition: "opacity 0.15s" }}
          >
            {Math.round(stats!.avgMs)}ms
          </text>
          <text
            x={0} y={-(spec.h * 0.50) + 16}
            textAnchor="middle"
            fontSize={7} fontFamily="monospace"
            fill={heat.stroke} opacity={0.50}
            style={{ userSelect: "none" }}
          >
            {((1 - (stats?.errorRate ?? 0)) * 100).toFixed(0)}%
          </text>
        </>
      )}
    </g>
  );
}

/* ══════════════════════════════════════════════════════════════
   HAND SVG — one hand with palm + fingers
══════════════════════════════════════════════════════════════ */
function HandSVG({
  specs, palmPath, side, data, hovered, onHover,
}: {
  specs: Spec[];
  palmPath: string;
  side: "left" | "right";
  data: Record<string, FingerStats | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
}) {
  return (
    <svg viewBox="0 0 160 220" width={160} height={220}
      aria-label={`${side} hand finger heatmap`}
      style={{ overflow: "visible" }}
    >
      {/* Palm silhouette — dark base matching KairoKey code surface */}
      <path d={palmPath} fill="#111118" stroke="#1e1e2c" strokeWidth={1.2} />

      {/* Fingers rendered on top of palm */}
      {specs.map((spec) => (
        <FingerEl
          key={spec.code}
          spec={spec}
          stats={data[spec.code]}
          isHov={hovered === spec.code}
          anyHov={hovered !== null}
          onHover={onHover}
        />
      ))}

      {/* Hand side label at wrist */}
      <text
        x="80" y="218"
        textAnchor="middle" fontSize="7" fontFamily="monospace"
        fill="#2a2a3a" style={{ userSelect: "none" }}
      >
        {side.toUpperCase()}
      </text>
    </svg>
  );
}

/* ══════════════════════════════════════════════════════════════
   STAT CHIP ROW — small data badges below each hand
══════════════════════════════════════════════════════════════ */
function StatRow({
  specs, data, hovered, onHover, flip,
}: {
  specs: Spec[];
  data: Record<string, FingerStats | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
  flip?: boolean;
}) {
  // Only show the 4 main fingers (exclude thumb: tilt > 90°)
  const main = specs.filter((s) => Math.abs(s.tilt) <= 90);
  const ordered = flip ? [...main].reverse() : main;

  return (
    <div className={cn("flex gap-1", flip ? "flex-row-reverse" : "flex-row")}>
      {ordered.map((spec) => {
        const stats = data[spec.code];
        const hasData = !!stats && stats.count > 0;
        const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
        const isHov = hovered === spec.code;
        return (
          <div
            key={spec.code}
            className="flex flex-col items-center rounded px-1.5 py-1 border min-w-[36px]"
            style={{
              borderColor: isHov && hasData ? heat.stroke : "#252530",
              background: isHov && hasData ? heat.fill : "#0f0f13",
              boxShadow: isHov && hasData ? `0 0 10px ${heat.glow}55` : "none",
              transition: "all 0.15s ease",
              cursor: "default",
            }}
            onMouseEnter={() => onHover(spec.code)}
            onMouseLeave={() => onHover(null)}
          >
            <span
              className="font-mono font-semibold tabular-nums leading-none"
              style={{ fontSize: 10, color: hasData ? heat.stroke : "#333" }}
            >
              {hasData ? Math.round(stats!.avgMs) : "—"}
            </span>
            <span className="text-[7px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[spec.code].replace("L. ", "").replace("R. ", "").slice(0, 3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   TOOLTIP — shown beside the header when a finger is hovered
══════════════════════════════════════════════════════════════ */
function Tooltip({ code, stats }: { code: FingerCode; stats: FingerStats | undefined }) {
  const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0);
  const topMistypes = stats
    ? Object.entries(stats.mistypes ?? {}).sort(([, a], [, b]) => b - a).slice(0, 6)
    : [];
  return (
    <div
      className="border rounded-lg px-3 py-2.5 text-xs font-mono shadow-2xl min-w-[185px] shrink-0"
      style={{
        borderColor: heat.stroke + "55",
        background: heat.fill,
        boxShadow: `0 0 32px ${heat.glow}22, 0 8px 32px rgba(0,0,0,0.75)`,
      }}
    >
      <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-white/10">
        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: heat.stroke }} />
        <span className="font-semibold text-[13px]" style={{ color: heat.stroke }}>
          {FINGER_LABELS[code]}
        </span>
        <span
          className="ml-auto text-[9px] px-1.5 py-0.5 rounded border"
          style={{ color: heat.stroke, borderColor: heat.stroke + "40" }}
        >
          {heat.label}
        </span>
      </div>
      {stats && stats.count > 0 ? (
        <div className="space-y-1.5 text-muted-foreground/65">
          <div className="flex justify-between gap-6">
            <span>Avg latency</span>
            <span className="font-semibold" style={{ color: heat.stroke }}>
              {Math.round(stats.avgMs)}ms
            </span>
          </div>
          <div className="flex justify-between gap-6">
            <span>Accuracy</span>
            <span className={cn("font-semibold",
              stats.errorRate < 0.05 ? "text-emerald-400" :
              stats.errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
            )}>
              {((1 - stats.errorRate) * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between gap-6">
            <span>Keystrokes</span>
            <span className="text-white/55">{stats.count.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span>Errors</span>
            <span className="text-red-400">{stats.errorCount}</span>
          </div>
          {topMistypes.length > 0 && (
            <div className="pt-1.5 border-t border-white/10">
              <span className="text-[9px] opacity-40">Mistypes: </span>
              <span className="text-white/55 tracking-widest">
                {topMistypes.map(([c]) => c === " " ? "⎵" : c).join("  ")}
              </span>
            </div>
          )}
        </div>
      ) : (
        <span className="text-muted-foreground/40 text-[10px]">No data this session</span>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LEGEND
══════════════════════════════════════════════════════════════ */
function Legend() {
  const tiers = [
    { label: "Fast", ms: 80  },
    { label: "Good", ms: 155 },
    { label: "Fair", ms: 240 },
    { label: "Slow", ms: 350 },
    { label: "Weak", ms: 500 },
  ];
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-widest">Speed</span>
      {tiers.map(({ label, ms }) => {
        const h = getHeat(ms, 0);
        return (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm border"
              style={{ background: h.fill, borderColor: h.stroke + "80" }} />
            <span className="text-[9px] font-mono text-muted-foreground/50">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   MAIN EXPORT
══════════════════════════════════════════════════════════════ */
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
        .sort(([, a], [, b]) =>
          (b.avgMs + b.errorRate * 160) - (a.avgMs + a.errorRate * 160)
        )[0]?.[0]
    : null;

  const lData = Object.fromEntries(LEFT.map((s) => [s.code, fingerLatency[s.code]]));
  const rData = Object.fromEntries(RIGHT.map((s) => [s.code, fingerLatency[s.code]]));

  return (
    <div
      className="border border-border rounded-lg p-5 flex flex-col gap-5"
      style={{ background: "#09090d" }}
    >
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/55">
              {title}
            </span>
            {worstFinger && (
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                style={{
                  color: getHeat(
                    fingerLatency[worstFinger]?.avgMs ?? 0,
                    fingerLatency[worstFinger]?.errorRate ?? 0
                  ).stroke,
                  borderColor: getHeat(
                    fingerLatency[worstFinger]?.avgMs ?? 0,
                    fingerLatency[worstFinger]?.errorRate ?? 0
                  ).stroke + "40",
                  background: getHeat(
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
            <p className="text-[9px] font-mono text-muted-foreground/35 mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Live tooltip */}
        {hovered && <Tooltip code={hovered} stats={fingerLatency[hovered]} />}
      </div>

      {!hasData ? (
        <div className="flex items-center justify-center py-10 text-xs text-muted-foreground/35 font-mono">
          Complete a session to see finger diagnostics
        </div>
      ) : (
        <>
          {/* ── Two-hand SVG diagram ── */}
          <div className="flex items-end justify-center gap-10 overflow-x-auto py-1">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG
                specs={LEFT} palmPath={L_PALM} side="left"
                data={lData} hovered={hovered} onHover={setHovered}
              />
              <StatRow specs={LEFT} data={lData} hovered={hovered} onHover={setHovered} />
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG
                specs={RIGHT} palmPath={R_PALM} side="right"
                data={rData} hovered={hovered} onHover={setHovered}
              />
              <StatRow specs={RIGHT} data={rData} hovered={hovered} onHover={setHovered} flip />
            </div>
          </div>

          {/* ── Legend + hint ── */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <Legend />
            {!hovered && (
              <span className="text-[9px] font-mono text-muted-foreground/25">
                hover a finger
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
