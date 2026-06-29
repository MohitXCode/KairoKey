"use client";

/**
 * ProgressiveFingerHeatmap — Dashboard component
 *
 * Uses the EXACT same Cloudinary hand illustration as FingerHeatmap.
 * Powered by aggregated multi-session data.
 * Includes an "Early vs Recent" growth comparison tab.
 */

import React, { useEffect, useState, useCallback } from "react";
import { Loader2, RefreshCw, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FingerCode } from "@/lib/typing/finger-map";
import { FINGER_LABELS, ALL_FINGERS } from "@/lib/typing/finger-map";

/* ══════════════════════════════════════════════════════════════
   TYPES
══════════════════════════════════════════════════════════════ */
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
══════════════════════════════════════════════════════════════ */
function getHeat(avgMs: number, errorRate: number, isDark: boolean) {
  const s = avgMs + errorRate * 160;
  if (!avgMs)  return { fill: "transparent",  label: "—",    glow: "transparent" };
  if (s < 120) return { fill: isDark ? "#38bdf8" : "#0284c7", label: "Fast",  glow: "#38bdf8"  };
  if (s < 190) return { fill: isDark ? "#4ade80" : "#16a34a", label: "Good",  glow: "#22c55e"  };
  if (s < 290) return { fill: isDark ? "#fbbf24" : "#d97706", label: "Fair",  glow: "#f59e0b"  };
  if (s < 400) return { fill: isDark ? "#fb923c" : "#ea580c", label: "Slow",  glow: "#f97316"  };
  return         { fill: isDark ? "#f87171" : "#dc2626", label: "Weak",  glow: "#ef4444"  };
}

/* ══════════════════════════════════════════════════════════════
   FINGER REGION PATHS (same as FingerHeatmap)
   ViewBox: 1536 × 1024
══════════════════════════════════════════════════════════════ */
interface FingerRegion {
  code: FingerCode;
  path: string;
  cx: number;
  cy: number;
}

const FINGER_REGIONS: FingerRegion[] = [
  // Left hand
  {
    code: "lp",
    path: "M 118 500 C 108 460 100 400 97 350 C 94 305 95 268 98 232 A 26 30 0 0 1 152 228 C 155 265 158 305 160 350 C 162 398 162 455 160 500 Z",
    cx: 129, cy: 360,
  },
  {
    code: "lr",
    path: "M 168 492 C 162 445 158 390 157 340 C 156 292 158 255 162 218 A 28 32 0 0 1 220 215 C 224 254 226 293 226 340 C 226 390 224 445 220 492 Z",
    cx: 193, cy: 348,
  },
  {
    code: "lm",
    path: "M 228 488 C 222 438 219 382 219 328 C 219 278 222 240 226 200 A 30 34 0 0 1 284 198 C 288 238 290 278 290 328 C 290 382 287 438 283 488 Z",
    cx: 255, cy: 340,
  },
  {
    code: "li",
    path: "M 290 492 C 286 445 283 390 283 338 C 283 290 286 254 290 218 A 28 30 0 0 1 348 220 C 352 256 354 292 354 338 C 354 390 351 445 346 492 Z",
    cx: 317, cy: 348,
  },
  {
    code: "lt",
    path: "M 348 520 C 360 510 375 498 392 488 C 404 480 420 472 432 470 A 24 28 0 0 1 450 522 C 440 532 424 542 410 550 C 393 560 372 568 355 572 Z",
    cx: 400, cy: 518,
  },
  // Right hand
  {
    code: "rt",
    path: "M 1086 520 C 1074 510 1060 498 1044 488 C 1030 480 1016 472 1002 470 A 24 28 0 0 0 986 522 C 996 532 1012 542 1026 550 C 1044 560 1066 568 1082 572 Z",
    cx: 1036, cy: 518,
  },
  {
    code: "ri",
    path: "M 1088 492 C 1085 445 1082 390 1082 338 C 1082 290 1085 254 1088 218 A 28 30 0 0 0 1148 220 C 1150 256 1150 292 1150 338 C 1150 390 1148 445 1144 492 Z",
    cx: 1116, cy: 348,
  },
  {
    code: "rm",
    path: "M 1152 488 C 1148 438 1146 382 1146 328 C 1146 278 1148 240 1152 200 A 30 34 0 0 0 1210 198 C 1214 238 1216 278 1216 328 C 1216 382 1213 438 1208 488 Z",
    cx: 1180, cy: 340,
  },
  {
    code: "rr",
    path: "M 1214 492 C 1210 445 1208 390 1208 340 C 1208 292 1210 255 1214 218 A 28 32 0 0 0 1272 215 C 1275 254 1278 293 1278 340 C 1278 390 1275 445 1270 492 Z",
    cx: 1242, cy: 348,
  },
  {
    code: "rp",
    path: "M 1278 500 C 1276 455 1276 398 1278 350 C 1280 305 1282 265 1284 228 A 26 30 0 0 0 1338 232 C 1340 268 1338 305 1336 350 C 1334 400 1326 460 1316 500 Z",
    cx: 1308, cy: 360,
  },
];

const IMAGE_W = 1536;
const IMAGE_H = 1024;
const IMAGE_URL =
  "https://res.cloudinary.com/dhnxkwbqd/image/upload/v1782726254/FingerHeatmap_qsm8su.png";

/* ══════════════════════════════════════════════════════════════
   HAND ILLUSTRATION + HEAT OVERLAY
══════════════════════════════════════════════════════════════ */
function HandOverlay({
  data, hovered, onHover, isDark,
}: {
  data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
  isDark: boolean;
}) {
  return (
    <div
      className="relative w-full select-none"
      style={{ aspectRatio: `${IMAGE_W} / ${IMAGE_H}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={IMAGE_URL}
        alt="Hand finger heatmap"
        className="absolute inset-0 w-full h-full object-contain"
        style={{ filter: isDark ? "invert(1) brightness(0.85)" : "none" }}
      />
      <svg
        viewBox={`0 0 ${IMAGE_W} ${IMAGE_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 w-full h-full"
        style={{ overflow: "visible" }}
      >
        {FINGER_REGIONS.map((region) => {
          const d = data[region.code];
          const hasData = !!d && d.count > 0;
          const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0, isDark);
          const isHov = hovered === region.code;
          return (
            <g key={region.code}>
              {hasData && (
                <path
                  d={region.path}
                  fill={heat.fill}
                  fillOpacity={isHov ? 0.75 : 0.52}
                  style={{
                    mixBlendMode: isDark ? "screen" : "multiply",
                    transition: "fill-opacity 0.15s",
                  }}
                />
              )}
              <path
                d={region.path}
                fill="transparent"
                style={{ cursor: hasData ? "pointer" : "default" }}
                onMouseEnter={() => hasData && onHover(region.code)}
                onMouseLeave={() => onHover(null)}
              />
              {isHov && hasData && (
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

      {/* Floating tooltip */}
      {hovered && (() => {
        const region = FINGER_REGIONS.find((r) => r.code === hovered);
        const d = data[hovered];
        if (!region || !d) return null;
        const heat = getHeat(d.avgMs, d.errorRate, isDark);
        const pctX = (region.cx / IMAGE_W) * 100;
        const pctY = (region.cy / IMAGE_H) * 100;
        const topMistypes = Object.entries(d.mistypes ?? {}).sort(([,a],[,b])=>b-a).slice(0,5);
        return (
          <div
            className="absolute z-20 border rounded-lg px-3 py-2.5 text-xs font-mono shadow-2xl min-w-[185px] pointer-events-none animate-in fade-in duration-150"
            style={{
              left: `${pctX}%`, top: `${pctY}%`,
              transform: "translate(-50%, -108%)",
              borderColor: heat.fill + "60",
              background: isDark ? "#0d0d10" : "#ffffff",
              boxShadow: `0 0 24px ${heat.glow}22, 0 8px 24px rgba(0,0,0,0.45)`,
            }}
          >
            <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-current/10">
              <span className="w-2 h-2 rounded-full" style={{ background: heat.fill }} />
              <span className="font-semibold text-[11px]" style={{ color: heat.fill }}>
                {FINGER_LABELS[hovered]}
              </span>
              <span className="ml-auto text-[9px] px-1 py-0.5 rounded border"
                style={{ color: heat.fill, borderColor: heat.fill + "40" }}>{heat.label}</span>
            </div>
            <div className="space-y-1 text-muted-foreground/65">
              <div className="flex justify-between gap-6">
                <span>Avg latency</span>
                <span className="font-semibold" style={{ color: heat.fill }}>{Math.round(d.avgMs)}ms</span>
              </div>
              <div className="flex justify-between gap-6">
                <span>Accuracy</span>
                <span className={cn(d.errorRate < 0.05 ? "text-emerald-400" : d.errorRate < 0.15 ? "text-yellow-400" : "text-red-400")}>
                  {((1 - d.errorRate) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between gap-6">
                <span>Keystrokes</span>
                <span className="text-foreground/50">{d.count.toLocaleString()}</span>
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
          </div>
        );
      })()}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   STAT CHIP ROW
══════════════════════════════════════════════════════════════ */
function StatRow({ codes, data, hovered, onHover, isDark, reverse }: {
  codes: FingerCode[]; data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
  isDark: boolean; reverse?: boolean;
}) {
  const ordered = reverse ? [...codes].reverse() : codes;
  return (
    <div className={cn("flex gap-1.5", reverse ? "flex-row-reverse" : "flex-row")}>
      {ordered.map((code) => {
        const d = data[code];
        const hasData = !!d && d.count > 0;
        const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0, isDark);
        const isHov = hovered === code;
        return (
          <div key={code}
            className="flex flex-col items-center rounded px-1.5 py-1 border min-w-[40px] transition-all duration-150"
            style={{
              borderColor: isHov && hasData ? heat.fill : "var(--border)",
              background: isHov && hasData ? heat.fill + "22" : "transparent",
              boxShadow: isHov && hasData ? `0 0 10px ${heat.glow}44` : "none",
              cursor: "default",
            }}
            onMouseEnter={() => onHover(code)}
            onMouseLeave={() => onHover(null)}
          >
            <span className="font-mono font-semibold tabular-nums leading-none"
              style={{ fontSize: 10, color: hasData ? heat.fill : "var(--muted-foreground)" }}>
              {hasData ? Math.round(d!.avgMs) : "—"}
            </span>
            <span className="text-[7px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[code].replace("L. ","").replace("R. ","").slice(0,3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LEGEND
══════════════════════════════════════════════════════════════ */
function Legend({ isDark }: { isDark: boolean }) {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-widest">Speed</span>
      {[{ms:80,l:"Fast"},{ms:155,l:"Good"},{ms:240,l:"Fair"},{ms:350,l:"Slow"},{ms:500,l:"Weak"}].map(({ ms, l }) => {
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
   GROWTH TAB
══════════════════════════════════════════════════════════════ */
function GrowthTab({
  early, recent, hovered, onHover, isDark,
}: {
  early: Record<string, FingerData>; recent: Record<string, FingerData>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
  isDark: boolean;
}) {
  const allMs = (ALL_FINGERS as FingerCode[]).flatMap((f) => [
    early[f]?.avgMs ?? 0, recent[f]?.avgMs ?? 0,
  ]).filter(Boolean);
  const maxMs = Math.max(...allMs, 1);

  function deltaInfo(delta: number) {
    if (Math.abs(delta) < 10) return { color: "#6b7280", icon: <Minus size={10} />, label: `±${Math.abs(Math.round(delta))}ms` };
    if (delta < 0)             return { color: "#4ade80", icon: <TrendingUp size={10} />, label: `−${Math.abs(Math.round(delta))}ms` };
    return                            { color: "#f87171", icon: <TrendingDown size={10} />, label: `+${Math.round(delta)}ms` };
  }

  const LEFT_ORDER:  FingerCode[] = ["lp","lr","lm","li","lt"];
  const RIGHT_ORDER: FingerCode[] = ["rt","ri","rm","rr","rp"];

  function Row({ code }: { code: FingerCode }) {
    const e = early[code], r = recent[code];
    if (!e && !r) return null;
    const earlyMs = e?.avgMs ?? 0, recentMs = r?.avgMs ?? 0;
    const delta = deltaInfo(recentMs - earlyMs);
    const isHov = hovered === code;
    const heat = getHeat(recentMs, r?.errorRate ?? 0, isDark);
    return (
      <div className={cn("flex items-center gap-2.5 px-2 py-1.5 rounded transition-colors cursor-default", isHov && "bg-white/[0.03]")}
        onMouseEnter={() => onHover(code)} onMouseLeave={() => onHover(null)}>
        <span className="font-mono text-[10px] text-muted-foreground/60 w-[68px] shrink-0">
          {FINGER_LABELS[code]}
        </span>
        <div className="flex-1 flex flex-col gap-0.5">
          {earlyMs > 0 && (
            <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-white/14"
                style={{ width:`${(earlyMs/maxMs)*100}%`, transition:"width 0.7s ease" }} />
            </div>
          )}
          {recentMs > 0 && (
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full rounded-full"
                style={{ width:`${(recentMs/maxMs)*100}%`, background:heat.fill,
                  boxShadow:isHov ? `0 0 6px ${heat.glow}80` : "none", transition:"width 0.7s ease" }} />
            </div>
          )}
        </div>
        <div className="flex items-center gap-0.5 font-mono text-[10px] w-[62px] justify-end shrink-0"
          style={{ color: delta.color }}>
          {delta.icon}<span>{delta.label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 flex-wrap px-2">
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-1.5 rounded-full bg-white/14" />
          <span className="text-[9px] font-mono text-muted-foreground/50">Early sessions</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-10 h-2 rounded-full" style={{ background:"linear-gradient(90deg,#4ade80,#38bdf8)" }} />
          <span className="text-[9px] font-mono text-muted-foreground/50">Recent sessions</span>
        </div>
        <div className="ml-auto flex gap-3">
          <span className="text-[9px] font-mono text-emerald-400">↑ faster</span>
          <span className="text-[9px] font-mono text-red-400">↓ slower</span>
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

/* ══════════════════════════════════════════════════════════════
   MAIN EXPORT
══════════════════════════════════════════════════════════════ */
export function ProgressiveFingerHeatmap() {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]         = useState<"heatmap"|"growth">("heatmap");
  const [hovered, setHovered] = useState<FingerCode | null>(null);
  const isDark = useIsDark();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/finger-heatmap");
      if (!res.ok) throw new Error("failed");
      setApiData(await res.json() as ApiResponse);
    } catch { setApiData(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const hasData   = !!apiData && apiData.sessionCount > 0;
  const hasGrowth = hasData &&
    Object.keys(apiData!.early).length > 0 &&
    Object.keys(apiData!.recent).length > 0;

  const worstFinger = hasData
    ? (Object.entries(apiData!.current) as [FingerCode, FingerData][])
        .filter(([,s]) => s.count > 0)
        .sort(([,a],[,b]) => (b.avgMs + b.errorRate*160) - (a.avgMs + a.errorRate*160))[0]?.[0]
    : null;

  const mostImproved = hasGrowth
    ? (ALL_FINGERS as FingerCode[])
        .filter((f) => apiData!.early[f] && apiData!.recent[f])
        .map((f) => ({ code:f, delta: apiData!.recent[f].avgMs - apiData!.early[f].avgMs }))
        .sort((a,b) => a.delta - b.delta)[0]
    : null;

  const LEFT_CODES:  FingerCode[] = ["lp","lr","lm","li","lt"];
  const RIGHT_CODES: FingerCode[] = ["rt","ri","rm","rr","rp"];

  return (
    <div className="border border-border rounded-lg p-5 flex flex-col gap-4">

      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/55">
              Finger Heatmap
            </span>
            {hasData && (
              <span className="text-[9px] font-mono text-muted-foreground/35">
                {apiData!.sessionCount} session{apiData!.sessionCount !== 1 ? "s" : ""}
              </span>
            )}
            {worstFinger && (() => {
              const h = getHeat(apiData!.current[worstFinger]?.avgMs??0, apiData!.current[worstFinger]?.errorRate??0, isDark);
              return (
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                  style={{ color:h.fill, borderColor:h.fill+"40", background:h.fill+"22" }}>
                  ↓ {FINGER_LABELS[worstFinger]}
                </span>
              );
            })()}
            {mostImproved && mostImproved.delta < -5 && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                ↑ {FINGER_LABELS[mostImproved.code]}
              </span>
            )}
          </div>
          <p className="text-[9px] font-mono text-muted-foreground/35 mt-0.5">
            Aggregated · hover a finger for details
          </p>
        </div>
        <button onClick={load} disabled={loading}
          className="inline-flex items-center gap-1 text-muted-foreground/40 hover:text-muted-foreground transition-colors">
          <RefreshCw size={10} className={loading ? "animate-spin" : ""} />
          <span className="text-[10px] font-mono">Refresh</span>
        </button>
      </div>

      {/* Tab bar */}
      {hasGrowth && (
        <div className="flex items-center gap-1 border-b border-white/5 pb-3">
          {[{id:"heatmap",label:"Heatmap"},{id:"growth",label:"Early vs Recent"}].map(({ id, label }) => (
            <button key={id} onClick={() => setTab(id as "heatmap"|"growth")}
              className={cn("px-3 py-1 rounded text-xs font-mono transition-all border",
                tab === id
                  ? "border-white/20 bg-white/10 text-white"
                  : "border-transparent text-muted-foreground/50 hover:text-muted-foreground hover:bg-white/5"
              )}>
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
          <HandOverlay
            data={apiData!.current}
            hovered={hovered}
            onHover={setHovered}
            isDark={isDark}
          />
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <StatRow codes={LEFT_CODES} data={apiData!.current} hovered={hovered} onHover={setHovered} isDark={isDark} />
            <StatRow codes={RIGHT_CODES} data={apiData!.current} hovered={hovered} onHover={setHovered} isDark={isDark} reverse />
          </div>
          <div className="flex items-center justify-between gap-4">
            <Legend isDark={isDark} />
            {!hovered && <span className="text-[9px] font-mono text-muted-foreground/25">hover a finger</span>}
          </div>
        </>
      ) : (
        <GrowthTab early={apiData!.early} recent={apiData!.recent} hovered={hovered} onHover={setHovered} isDark={isDark} />
      )}
    </div>
  );
}
