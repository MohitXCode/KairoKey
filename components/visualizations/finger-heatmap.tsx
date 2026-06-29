"use client";

/**
 * FingerHeatmap — uses the EXACT Cloudinary hand illustration as the base layer.
 *
 * Image: https://res.cloudinary.com/dhnxkwbqd/image/upload/v1782726254/FingerHeatmap_qsm8su.png
 * Dimensions: 1536 × 1024 px (both hands, light background, dark line-art)
 *
 * Strategy:
 *  1. Display the Cloudinary image at full width (both hands in one image)
 *  2. Overlay an SVG with the same 1536×1024 viewBox, positioned absolutely
 *  3. Each finger has a translucent filled path in the SVG
 *  4. mix-blend-mode: "multiply" blends heat colors with the light-background image
 *     (multiply makes white areas transparent → only the finger line-art picks up color)
 *  5. Dark mode: image is inverted via CSS filter (hue-rotate(180deg) invert),
 *     overlay blend mode switches to "screen"
 *
 * Finger region paths were traced from the 1536×1024 reference image.
 * Left hand:  lp=pinky, lr=ring, lm=middle, li=index, lt=thumb
 * Right hand: rp=pinky, rr=ring, rm=middle, ri=index, rt=thumb
 */

import React, { useState, useRef, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS } from "@/lib/typing/finger-map";
import type { FingerStats } from "@/lib/typing/keystroke-engine";

/* ══════════════════════════════════════════════════════════════
   THEME
══════════════════════════════════════════════════════════════ */
function useIsDark() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.classList.contains("dark"));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

/* ══════════════════════════════════════════════════════════════
   HEAT SCALE
   Light-mode fills use vivid colors that multiply against white background
   Dark-mode fills use bright additive colors that screen against dark
══════════════════════════════════════════════════════════════ */
interface HeatResult {
  fill: string;       // color used for multiply (light) or screen (dark)
  label: string;
  glow: string;
}

function getHeat(avgMs: number, errorRate: number, isDark: boolean): HeatResult {
  const s = avgMs + errorRate * 160;
  // Dark-mode: vivid saturated colors work with screen blend
  // Light-mode: saturated colors work with multiply blend (darken the hand)
  if (!avgMs)  return { fill: "transparent",  label: "—",    glow: "transparent" };
  if (s < 120) return { fill: isDark ? "#38bdf8" : "#0284c7", label: "Fast",  glow: "#38bdf8"  };
  if (s < 190) return { fill: isDark ? "#4ade80" : "#16a34a", label: "Good",  glow: "#22c55e"  };
  if (s < 290) return { fill: isDark ? "#fbbf24" : "#d97706", label: "Fair",  glow: "#f59e0b"  };
  if (s < 400) return { fill: isDark ? "#fb923c" : "#ea580c", label: "Slow",  glow: "#f97316"  };
  return         { fill: isDark ? "#f87171" : "#dc2626", label: "Weak",  glow: "#ef4444"  };
}

/* ══════════════════════════════════════════════════════════════
   FINGER REGION PATHS
   ViewBox: 1536 × 1024 (matching the Cloudinary image dimensions)

   Coordinates traced by mapping the reference illustration:
   ─ Left hand occupies roughly x: 105–450, y: 150–750
   ─ Right hand occupies roughly x: 540–885, y: 150–750
   Each path is a closed polygon/bezier enclosing the finger body.
══════════════════════════════════════════════════════════════ */
interface FingerRegion {
  code: FingerCode;
  /** Closed SVG path enclosing the finger region */
  path: string;
  /** Approximate center [x, y] for label / tooltip anchor */
  cx: number;
  cy: number;
}

const FINGER_REGIONS: FingerRegion[] = [
  /* ─── LEFT HAND ──────────────────────────────────────────── */
  // Pinky (lp) — far left, angled ~20° outward
  {
    code: "lp",
    path: "M 118 500 C 108 460 100 400 97 350 C 94 305 95 268 98 232 " +
          "A 26 30 0 0 1 152 228 " +
          "C 155 265 158 305 160 350 C 162 398 162 455 160 500 Z",
    cx: 129, cy: 360,
  },
  // Ring (lr)
  {
    code: "lr",
    path: "M 168 492 C 162 445 158 390 157 340 C 156 292 158 255 162 218 " +
          "A 28 32 0 0 1 220 215 " +
          "C 224 254 226 293 226 340 C 226 390 224 445 220 492 Z",
    cx: 193, cy: 348,
  },
  // Middle (lm) — tallest
  {
    code: "lm",
    path: "M 228 488 C 222 438 219 382 219 328 C 219 278 222 240 226 200 " +
          "A 30 34 0 0 1 284 198 " +
          "C 288 238 290 278 290 328 C 290 382 287 438 283 488 Z",
    cx: 255, cy: 340,
  },
  // Index (li)
  {
    code: "li",
    path: "M 290 492 C 286 445 283 390 283 338 C 283 290 286 254 290 218 " +
          "A 28 30 0 0 1 348 220 " +
          "C 352 256 354 292 354 338 C 354 390 351 445 346 492 Z",
    cx: 317, cy: 348,
  },
  // Thumb (lt) — long diagonal toward lower right
  {
    code: "lt",
    path: "M 348 520 C 360 510 375 498 392 488 " +
          "C 404 480 420 472 432 470 " +
          "A 24 28 0 0 1 450 522 " +
          "C 440 532 424 542 410 550 " +
          "C 393 560 372 568 355 572 Z",
    cx: 400, cy: 518,
  },

  /* ─── RIGHT HAND ─────────────────────────────────────────── */
  // Thumb (rt) — long diagonal toward lower left
  {
    code: "rt",
    path: "M 1086 520 C 1074 510 1060 498 1044 488 " +
          "C 1030 480 1016 472 1002 470 " +
          "A 24 28 0 0 0 986 522 " +
          "C 996 532 1012 542 1026 550 " +
          "C 1044 560 1066 568 1082 572 Z",
    cx: 1036, cy: 518,
  },
  // Index (ri)
  {
    code: "ri",
    path: "M 1088 492 C 1085 445 1082 390 1082 338 C 1082 290 1085 254 1088 218 " +
          "A 28 30 0 0 0 1148 220 " +
          "C 1150 256 1150 292 1150 338 C 1150 390 1148 445 1144 492 Z",
    cx: 1116, cy: 348,
  },
  // Middle (rm)
  {
    code: "rm",
    path: "M 1152 488 C 1148 438 1146 382 1146 328 C 1146 278 1148 240 1152 200 " +
          "A 30 34 0 0 0 1210 198 " +
          "C 1214 238 1216 278 1216 328 C 1216 382 1213 438 1208 488 Z",
    cx: 1180, cy: 340,
  },
  // Ring (rr)
  {
    code: "rr",
    path: "M 1214 492 C 1210 445 1208 390 1208 340 C 1208 292 1210 255 1214 218 " +
          "A 28 32 0 0 0 1272 215 " +
          "C 1275 254 1278 293 1278 340 C 1278 390 1275 445 1270 492 Z",
    cx: 1242, cy: 348,
  },
  // Pinky (rp) — far right, angled ~20° outward
  {
    code: "rp",
    path: "M 1278 500 C 1276 455 1276 398 1278 350 C 1280 305 1282 265 1284 228 " +
          "A 26 30 0 0 0 1338 232 " +
          "C 1340 268 1338 305 1336 350 C 1334 400 1326 460 1316 500 Z",
    cx: 1308, cy: 360,
  },
];

/* ══════════════════════════════════════════════════════════════
   TOOLTIP — shown above hovered finger
══════════════════════════════════════════════════════════════ */
function Tooltip({ code, stats, isDark }: {
  code: FingerCode; stats: FingerStats | undefined; isDark: boolean;
}) {
  const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0, isDark);
  const topMistypes = stats
    ? Object.entries(stats.mistypes ?? {}).sort(([, a], [, b]) => b - a).slice(0, 6)
    : [];
  return (
    <div
      className="absolute z-20 border rounded-lg px-3 py-2.5 text-xs font-mono shadow-2xl min-w-[190px] pointer-events-none"
      style={{
        top: -8,
        left: "50%",
        transform: "translate(-50%, -100%)",
        borderColor: heat.fill + "60",
        background: isDark ? "#0d0d10" : "#ffffff",
        boxShadow: `0 0 24px ${heat.glow}22, 0 8px 24px rgba(0,0,0,0.45)`,
      }}
    >
      <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-current/10">
        <span className="w-2 h-2 rounded-full" style={{ background: heat.fill }} />
        <span className="font-semibold text-[11px]" style={{ color: heat.fill }}>
          {FINGER_LABELS[code]}
        </span>
        <span className="ml-auto text-[9px] px-1 py-0.5 rounded border"
          style={{ color: heat.fill, borderColor: heat.fill + "40" }}>{heat.label}</span>
      </div>
      {stats && stats.count > 0 ? (
        <div className="space-y-1 text-muted-foreground/65">
          <div className="flex justify-between gap-6">
            <span>Avg latency</span>
            <span className="font-semibold" style={{ color: heat.fill }}>
              {Math.round(stats.avgMs)}ms
            </span>
          </div>
          <div className="flex justify-between gap-6">
            <span>Accuracy</span>
            <span className={cn(
              stats.errorRate < 0.05 ? "text-emerald-400" :
              stats.errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
            )}>{((1 - stats.errorRate) * 100).toFixed(1)}%</span>
          </div>
          <div className="flex justify-between gap-6">
            <span>Keystrokes</span>
            <span className="text-foreground/50">{stats.count.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span>Errors</span>
            <span className="text-red-400">{stats.errorCount}</span>
          </div>
          {topMistypes.length > 0 && (
            <div className="pt-1 border-t border-current/10 text-[9px]">
              <span className="opacity-40">Mistypes: </span>
              <span className="text-foreground/50 tracking-widest">
                {topMistypes.map(([c]) => c === " " ? "⎵" : c).join("  ")}
              </span>
            </div>
          )}
        </div>
      ) : (
        <p className="text-[10px] text-muted-foreground/40">No data this session</p>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LEGEND
══════════════════════════════════════════════════════════════ */
function Legend({ isDark }: { isDark: boolean }) {
  const tiers = [
    { l: "Fast", ms: 80  },
    { l: "Good", ms: 155 },
    { l: "Fair", ms: 240 },
    { l: "Slow", ms: 350 },
    { l: "Weak", ms: 500 },
  ];
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-widest">Speed</span>
      {tiers.map(({ l, ms }) => {
        const h = getHeat(ms, 0, isDark);
        return (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm" style={{ background: h.fill }} />
            <span className="text-[9px] font-mono text-muted-foreground/50">{l}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   STAT CHIP ROW
══════════════════════════════════════════════════════════════ */
function StatRow({ codes, data, hovered, onHover, isDark, reverse }: {
  codes: FingerCode[];
  data: Record<string, FingerStats | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
  isDark: boolean;
  reverse?: boolean;
}) {
  const ordered = reverse ? [...codes].reverse() : codes;
  return (
    <div className={cn("flex gap-1.5", reverse ? "flex-row-reverse" : "flex-row")}>
      {ordered.map((code) => {
        const stats = data[code];
        const hasData = !!stats && stats.count > 0;
        const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0, isDark);
        const isHov = hovered === code;
        return (
          <div key={code}
            className="flex flex-col items-center rounded px-1.5 py-1 border min-w-[40px] transition-all duration-150"
            style={{
              borderColor: isHov && hasData ? heat.fill : "var(--border)",
              background: isHov && hasData
                ? (isDark ? heat.fill + "22" : heat.fill + "18")
                : "transparent",
              boxShadow: isHov && hasData ? `0 0 10px ${heat.glow}44` : "none",
              cursor: "default",
            }}
            onMouseEnter={() => onHover(code)}
            onMouseLeave={() => onHover(null)}
          >
            <span className="font-mono font-semibold tabular-nums leading-none"
              style={{ fontSize: 10, color: hasData ? heat.fill : "var(--muted-foreground)" }}>
              {hasData ? Math.round(stats!.avgMs) : "—"}
            </span>
            <span className="text-[7px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[code].replace("L. ", "").replace("R. ", "").slice(0, 3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   MAIN EXPORT
══════════════════════════════════════════════════════════════ */
const IMAGE_W = 1536;
const IMAGE_H = 1024;

const IMAGE_URL =
  "https://res.cloudinary.com/dhnxkwbqd/image/upload/v1782726254/FingerHeatmap_qsm8su.png";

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
  const isDark = useIsDark();
  const containerRef = useRef<HTMLDivElement>(null);

  const hasData = Object.values(fingerLatency).some((s) => s?.count > 0);

  const worstFinger = hasData
    ? (Object.entries(fingerLatency) as [FingerCode, FingerStats][])
        .filter(([, s]) => s?.count > 0)
        .sort(([, a], [, b]) =>
          (b.avgMs + b.errorRate * 160) - (a.avgMs + a.errorRate * 160)
        )[0]?.[0]
    : null;

  const LEFT_CODES:  FingerCode[] = ["lp", "lr", "lm", "li", "lt"];
  const RIGHT_CODES: FingerCode[] = ["rt", "ri", "rm", "rr", "rp"];

  const anyHov = hovered !== null;

  return (
    <div className="border border-border rounded-lg p-5 flex flex-col gap-4">

      {/* ── Header ── */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/55">
          {title}
        </span>
        {worstFinger && (() => {
          const h = getHeat(fingerLatency[worstFinger]?.avgMs ?? 0, fingerLatency[worstFinger]?.errorRate ?? 0, isDark);
          return (
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
              style={{ color: h.fill, borderColor: h.fill + "40", background: h.fill + (isDark ? "22" : "18") }}>
              ↓ {FINGER_LABELS[worstFinger]}
            </span>
          );
        })()}
        {subtitle && (
          <p className="text-[9px] font-mono text-muted-foreground/35 ml-auto">{subtitle}</p>
        )}
      </div>

      {!hasData ? (
        <div className="flex items-center justify-center py-10 text-xs text-muted-foreground/35 font-mono">
          Complete a session to see finger diagnostics
        </div>
      ) : (
        <>
          {/* ── Hand illustration with SVG heat overlay ── */}
          <div
            ref={containerRef}
            className="relative w-full select-none"
            style={{ aspectRatio: `${IMAGE_W} / ${IMAGE_H}` }}
          >
            {/* Base image — the EXACT Cloudinary illustration */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={IMAGE_URL}
              alt="Hand finger heatmap illustration"
              className="absolute inset-0 w-full h-full object-contain"
              style={{
                // Dark mode: invert the light-bg image to get dark-bg white-lines style
                filter: isDark ? "invert(1) brightness(0.85)" : "none",
              }}
            />

            {/* SVG heat overlay — same viewBox as image dimensions */}
            <svg
              viewBox={`0 0 ${IMAGE_W} ${IMAGE_H}`}
              preserveAspectRatio="xMidYMid meet"
              className="absolute inset-0 w-full h-full"
              style={{ overflow: "visible" }}
            >
              {FINGER_REGIONS.map((region) => {
                const stats = fingerLatency[region.code];
                const hasFingerData = !!stats && stats.count > 0;
                const heat = getHeat(stats?.avgMs ?? 0, stats?.errorRate ?? 0, isDark);
                const isHov = hovered === region.code;

                return (
                  <g key={region.code}>
                    {/* Heat fill with blend mode */}
                    {hasFingerData && (
                      <path
                        d={region.path}
                        fill={heat.fill}
                        fillOpacity={isHov ? 0.75 : 0.52}
                        // multiply darkens light areas with the color → finger lines pick up the tint
                        // screen brightens dark areas → works when image is inverted for dark mode
                        style={{
                          mixBlendMode: isDark ? "screen" : "multiply",
                          transition: "fill-opacity 0.15s",
                        }}
                      />
                    )}

                    {/* Invisible hit area for hover (always present) */}
                    <path
                      d={region.path}
                      fill="transparent"
                      style={{ cursor: hasFingerData ? "pointer" : "default" }}
                      onMouseEnter={() => hasFingerData && setHovered(region.code)}
                      onMouseLeave={() => setHovered(null)}
                    />

                    {/* Glow ring on hover */}
                    {isHov && hasFingerData && (
                      <path
                        d={region.path}
                        fill="none"
                        stroke={heat.fill}
                        strokeWidth={4}
                        opacity={0.5}
                        style={{
                          filter: `drop-shadow(0 0 8px ${heat.glow})`,
                          mixBlendMode: isDark ? "screen" : "multiply",
                          pointerEvents: "none",
                        }}
                      />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Tooltip — shown near the hovered finger */}
            {hovered && (() => {
              const region = FINGER_REGIONS.find((r) => r.code === hovered);
              if (!region) return null;
              // Convert viewBox coords to % within the container
              const pctX = (region.cx / IMAGE_W) * 100;
              const pctY = (region.cy / IMAGE_H) * 100;
              return (
                <div
                  className="absolute pointer-events-none"
                  style={{ left: `${pctX}%`, top: `${pctY}%` }}
                >
                  <Tooltip code={hovered} stats={fingerLatency[hovered]} isDark={isDark} />
                </div>
              );
            })()}
          </div>

          {/* ── Stat chip rows ── */}
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <StatRow
              codes={LEFT_CODES}
              data={fingerLatency}
              hovered={hovered}
              onHover={setHovered}
              isDark={isDark}
            />
            <StatRow
              codes={RIGHT_CODES}
              data={fingerLatency}
              hovered={hovered}
              onHover={setHovered}
              isDark={isDark}
              reverse
            />
          </div>

          {/* ── Legend + hint ── */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <Legend isDark={isDark} />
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
