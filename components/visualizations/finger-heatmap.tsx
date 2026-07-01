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
  /* ─── LEFT HAND ─────────────────────────────────────────────────────
     Coordinates measured by clicking the actual 1536×1024 Cloudinary image.
     Each path: left-edge up → arc tip → right-edge down → base close.
     TL/TR = finger-tip corners; BL/BR = base (palm junction) corners.
  ─────────────────────────────────────────────────────────────────── */

  // Pinky (lp) — TL(201,317) TR(252,319) BL(236,495) BR(290,495)
  {
    code: "lp",
    //  Left edge up         Tip arc (CW)              Right edge down     Base
    path: "M 236 495" +
          " C 228 468 210 430 203 390 C 202 360 202 338 201 317" +
          " A 25 22 0 0 1 252 319" +
          " C 256 338 258 358 260 390 C 262 430 268 468 290 495 Z",
    cx: 246, cy: 406,
  },

  // Ring (lr) — TL(299,240) TR(350,244) BL(290,495) BR(366,477)
  {
    code: "lr",
    path: "M 290 495" +
          " C 288 450 292 390 295 340 C 296 290 297 265 299 240" +
          " A 26 24 0 0 1 350 244" +
          " C 353 268 356 294 358 340 C 360 390 362 450 366 477 Z",
    cx: 326, cy: 358,
  },

  // Middle (lm) — TL(378,215) TR(426,215) BL(366,477) BR(461,520)
  {
    code: "lm",
    path: "M 366 477" +
          " C 366 440 370 380 373 325 C 374 275 375 248 378 215" +
          " A 24 20 0 0 1 426 215" +
          " C 430 248 433 276 436 325 C 440 380 446 440 461 520 Z",
    cx: 413, cy: 366,
  },

  // Index (li) — TL(473,238) TR(518,237) BL(461,520) BR(544,597)
  {
    code: "li",
    path: "M 461 520" +
          " C 461 488 462 435 465 375 C 467 318 469 272 473 238" +
          " A 23 20 0 0 1 518 237" +
          " C 521 272 526 320 530 378 C 534 436 538 490 544 597 Z",
    cx: 499, cy: 388,
  },

  // Thumb (lt) — TL(582,454) TR(646,445) BL(544,597) BR(604,597)
  //  Thumb is diagonal, so we rotate the path concept accordingly
  {
    code: "lt",
    path: "M 544 597" +
          " C 548 582 558 565 566 550 C 572 538 577 498 582 454" +
          " A 28 20 0 0 1 646 445" +
          " C 646 488 642 535 638 556 C 630 574 620 590 604 597 Z",
    cx: 594, cy: 522,
  },

  /* ─── RIGHT HAND ─────────────────────────────────────────────────
     Right hand is mirrored. Measured points:
     rt thumb  TL(890,441) TR(950,448) BL(937,596) BR(999,596)
     ri index  TL(1000,230) TR(1040,237) BL(999,596) BR(1077,527)
     rm middle TL(1094,215) TR(1144,215) BL(1077,527) BR(1171,477)
     rr ring   TL(1178,245) TR(1233,243) BL(1171,477) BR(1249,494)
     rp pinky  TL(1278,315) TR(1329,314) BL(1249,494) BR(1306,494)
  ─────────────────────────────────────────────────────────────────── */

  // Thumb (rt)
  {
    code: "rt",
    path: "M 937 596" +
          " C 923 590 912 574 906 556 C 900 535 896 488 890 441" +
          " A 28 20 0 0 0 950 448" +
          " C 956 498 962 538 968 550 C 978 565 988 582 999 596 Z",
    cx: 944, cy: 522,
  },

  // Index (ri)
  {
    code: "ri",
    path: "M 999 596" +
          " C 1004 490 1006 436 1006 378 C 1007 320 1005 272 1000 230" +
          " A 23 20 0 0 0 1040 237" +
          " C 1044 272 1048 318 1052 375 C 1056 435 1062 488 1077 527 Z",
    cx: 1035, cy: 388,
  },

  // Middle (rm)
  {
    code: "rm",
    path: "M 1077 527" +
          " C 1088 440 1090 380 1092 325 C 1093 276 1093 248 1094 215" +
          " A 24 20 0 0 0 1144 215" +
          " C 1148 248 1150 276 1152 325 C 1154 380 1158 440 1171 477 Z",
    cx: 1120, cy: 366,
  },

  // Ring (rr)
  {
    code: "rr",
    path: "M 1171 477" +
          " C 1175 450 1177 394 1178 340 C 1179 294 1179 268 1178 245" +
          " A 26 24 0 0 0 1233 243" +
          " C 1234 266 1235 292 1236 340 C 1238 390 1243 450 1249 494 Z",
    cx: 1207, cy: 358,
  },

  // Pinky (rp)
  {
    code: "rp",
    path: "M 1249 494" +
          " C 1264 468 1272 430 1276 390 C 1278 358 1278 338 1278 315" +
          " A 25 22 0 0 0 1329 314" +
          " C 1330 338 1330 360 1330 390 C 1332 430 1322 468 1306 494 Z",
    cx: 1290, cy: 406,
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
