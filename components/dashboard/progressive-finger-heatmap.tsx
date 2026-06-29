"use client";

/**
 * ProgressiveFingerHeatmap — Dashboard component
 *
 * Same line-art hand illustration as FingerHeatmap but powered by
 * aggregated multi-session data.  Includes an "Early vs Recent"
 * growth comparison tab.
 *
 * Dark mode  → white outlines, dark heat fills
 * Light mode → dark outlines, pastel heat fills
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
   THEME DETECTION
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
function getHeat(avgMs: number, errorRate: number) {
  const s = avgMs + errorRate * 160;
  if (!avgMs)  return { darkFill:"transparent", lightFill:"transparent", strokeHeat:"currentColor", glow:"transparent", label:"—"   };
  if (s < 120) return { darkFill:"#0c3d5a",     lightFill:"#bae6fd",     strokeHeat:"#0ea5e9",    glow:"#38bdf8",     label:"Fast" };
  if (s < 190) return { darkFill:"#022c16",     lightFill:"#bbf7d0",     strokeHeat:"#16a34a",    glow:"#22c55e",     label:"Good" };
  if (s < 290) return { darkFill:"#3d1900",     lightFill:"#fef08a",     strokeHeat:"#ca8a04",    glow:"#f59e0b",     label:"Fair" };
  if (s < 400) return { darkFill:"#3d1200",     lightFill:"#fed7aa",     strokeHeat:"#ea580c",    glow:"#f97316",     label:"Slow" };
  return         { darkFill:"#340f0f",     lightFill:"#fecaca",     strokeHeat:"#dc2626",    glow:"#ef4444",     label:"Weak" };
}

/* ══════════════════════════════════════════════════════════════
   FINGER DEFINITIONS — line-art paths  (viewBox 0 0 200 310)
══════════════════════════════════════════════════════════════ */
interface FingerDef {
  code: FingerCode;
  fillPath: string;
  nail: [number, number, number, number];
  crease1: string;
  crease2: string;
}

const LEFT_FINGERS: FingerDef[] = [
  {
    code: "lp",
    fillPath:
      "M 18 168 C 14 150 10 128 9 108 C 8 88 8 76 9 65 A 12 13 0 0 1 30 62 " +
      "C 33 74 35 90 36 108 C 37 126 38 144 38 162 Q 28 167 18 168 Z",
    nail: [19.5, 68.5, 7.5, 5.5],
    crease1: "M 11 95  Q 19 88  28 95",
    crease2: "M 11 122 Q 19 115 28 122",
  },
  {
    code: "lr",
    fillPath:
      "M 46 160 C 44 142 44 118 45 98 C 46 80 48 66 51 52 A 12 13 0 0 1 72 51 " +
      "C 74 65 74 82 74 100 C 74 118 73 140 72 158 Q 59 161 46 160 Z",
    nail: [61.5, 57.5, 8, 5.8],
    crease1: "M 46  84 Q 62  77 73  84",
    crease2: "M 46 113 Q 62 106 73 113",
  },
  {
    code: "lm",
    fillPath:
      "M 80 150 C 79 132 79 106 80 84 C 81 64 83 50 86 40 A 13 14 0 0 1 108 38 " +
      "C 110 50 111 68 112 88 C 113 108 113 130 113 150 Q 96 153 80 150 Z",
    nail: [97, 45.5, 9, 6.5],
    crease1: "M 80  73 Q 96  66 112  73",
    crease2: "M 80 102 Q 96  95 112 102",
  },
  {
    code: "li",
    fillPath:
      "M 118 155 C 117 136 117 112 119 90 C 121 70 123 58 126 49 A 12 13 0 0 1 146 50 " +
      "C 148 62 149 78 149 96 C 149 116 148 138 147 156 Q 132 158 118 155 Z",
    nail: [136, 56, 8, 6],
    crease1: "M 118  80 Q 136  73 148  80",
    crease2: "M 118 109 Q 136 102 148 109",
  },
  {
    code: "lt",
    fillPath:
      "M 153 183 C 158 197 167 216 172 234 C 176 246 173 258 167 267 A 11 12 0 0 1 147 267 " +
      "C 140 259 135 246 131 232 C 127 218 125 204 124 188 Q 138 184 153 183 Z",
    nail: [157, 261, 7.5, 5.5],
    crease1: "M 126 208 Q 148 201 170 210",
    crease2: "M 128 230 Q 150 223 170 232",
  },
];

const RIGHT_FINGERS: FingerDef[] = [
  {
    code: "rp",
    fillPath:
      "M 182 168 C 186 150 190 128 191 108 C 192 88 192 76 191 65 A 12 13 0 0 0 170 62 " +
      "C 167 74 165 90 164 108 C 163 126 162 144 162 162 Q 172 167 182 168 Z",
    nail: [180.5, 68.5, 7.5, 5.5],
    crease1: "M 189 95  Q 181  88 172  95",
    crease2: "M 189 122 Q 181 115 172 122",
  },
  {
    code: "rr",
    fillPath:
      "M 154 160 C 156 142 156 118 155 98 C 154 80 152 66 149 52 A 12 13 0 0 0 128 51 " +
      "C 126 65 126 82 126 100 C 126 118 127 140 128 158 Q 141 161 154 160 Z",
    nail: [138.5, 57.5, 8, 5.8],
    crease1: "M 154  84 Q 138  77 127  84",
    crease2: "M 154 113 Q 138 106 127 113",
  },
  {
    code: "rm",
    fillPath:
      "M 120 150 C 121 132 121 106 120 84 C 119 64 117 50 114 40 A 13 14 0 0 0 92 38 " +
      "C 90 50 89 68 88 88 C 87 108 87 130 87 150 Q 104 153 120 150 Z",
    nail: [103, 45.5, 9, 6.5],
    crease1: "M 120  73 Q 104  66 88  73",
    crease2: "M 120 102 Q 104  95 88 102",
  },
  {
    code: "ri",
    fillPath:
      "M 82 155 C 83 136 83 112 81 90 C 79 70 77 58 74 49 A 12 13 0 0 0 54 50 " +
      "C 52 62 51 78 51 96 C 51 116 52 138 53 156 Q 68 158 82 155 Z",
    nail: [64, 56, 8, 6],
    crease1: "M 82  80 Q 64  73 52  80",
    crease2: "M 82 109 Q 64 102 52 109",
  },
  {
    code: "rt",
    fillPath:
      "M 47 183 C 42 197 33 216 28 234 C 24 246 27 258 33 267 A 11 12 0 0 0 53 267 " +
      "C 60 259 65 246 69 232 C 73 218 75 204 76 188 Q 62 184 47 183 Z",
    nail: [43, 261, 7.5, 5.5],
    crease1: "M 74 208 Q 52 201 30 210",
    crease2: "M 72 230 Q 50 223 30 232",
  },
];

const L_PALM =
  "M 18 168 C 14 185 11 202 11 220 C 11 238 13 255 16 268 " +
  "C 19 280 24 290 30 298 C 36 305 46 308 58 308 " +
  "L 128 308 C 138 305 144 298 147 288 " +
  "C 150 278 148 266 145 254 C 142 240 136 226 130 212 " +
  "C 126 200 124 192 124 188";

const R_PALM =
  "M 182 168 C 186 185 189 202 189 220 C 189 238 187 255 184 268 " +
  "C 181 280 176 290 170 298 C 164 305 154 308 142 308 " +
  "L 72 308 C 62 305 56 298 53 288 " +
  "C 50 278 52 266 55 254 C 58 240 64 226 70 212 " +
  "C 74 200 76 192 76 188";

const L_WEBS = [
  "M 38 162 Q 42 158 46 160",
  "M 72 158 Q 76 153 80 150",
  "M 113 150 Q 116 153 118 155",
  "M 147 156 C 150 166 151 175 153 183",
];
const R_WEBS = [
  "M 162 162 Q 158 158 154 160",
  "M 128 158 Q 124 153 120 150",
  "M 87 150 Q 84 153 82 155",
  "M 53 156 C 50 166 49 175 47 183",
];

/* ══════════════════════════════════════════════════════════════
   HAND SVG
══════════════════════════════════════════════════════════════ */
function HandSVG({
  fingers, palmPath, webs, side, data, hovered, onHover, isDark,
}: {
  fingers: FingerDef[]; palmPath: string; webs: string[]; side: "left"|"right";
  data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
  isDark: boolean;
}) {
  const outlineColor = isDark ? "rgba(255,255,255,0.82)" : "rgba(0,0,0,0.75)";
  const anyHov = hovered !== null;

  return (
    <svg viewBox="0 0 200 310" width={180} height={279}
      aria-label={`${side} hand`} style={{ overflow: "visible" }}>
      <defs>
        <filter id={`pglow-${side}`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {fingers.map((f) => {
        const d = data[f.code];
        const hasData = !!d && d.count > 0;
        const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
        const isHov = hovered === f.code;
        const stroke = isHov && hasData ? heat.strokeHeat : outlineColor;
        return (
          <g key={f.code}
            onMouseEnter={() => onHover(f.code)}
            onMouseLeave={() => onHover(null)}
            style={{ cursor: hasData ? "pointer" : "default", opacity: anyHov && !isHov ? 0.32 : 1, transition: "opacity 0.15s" }}
            filter={isHov && hasData ? `url(#pglow-${side})` : undefined}
          >
            <path d={f.fillPath}
              fill={hasData ? (isDark ? heat.darkFill : heat.lightFill) : "transparent"}
              stroke={stroke}
              strokeWidth={isHov && hasData ? 1.8 : 1.4}
              strokeLinejoin="round"
              style={{ transition: "fill 0.2s, stroke 0.15s" }}
            />
            <ellipse cx={f.nail[0]} cy={f.nail[1]} rx={f.nail[2]} ry={f.nail[3]}
              fill={isDark ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.7)"}
              stroke={stroke} strokeWidth={isHov && hasData ? 1.6 : 1.2}
              style={{ transition: "stroke 0.15s" }}
            />
            <path d={f.crease1} fill="none" stroke={stroke} strokeWidth={0.9} strokeLinecap="round" opacity={0.65} />
            <path d={f.crease2} fill="none" stroke={stroke} strokeWidth={0.9} strokeLinecap="round" opacity={0.65} />
            {hasData && (
              <text x={f.nail[0]} y={f.nail[1] + 60}
                textAnchor="middle" fontSize={8} fontFamily="monospace" fontWeight="600"
                fill={isHov ? heat.strokeHeat : outlineColor}
                opacity={isHov ? 0.95 : 0.65}
                style={{ userSelect: "none", transition: "opacity 0.15s" }}>
                {Math.round(d!.avgMs)}ms
              </text>
            )}
          </g>
        );
      })}

      <path d={palmPath} fill="none" stroke={outlineColor} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      {webs.map((w, i) => (
        <path key={i} d={w} fill="none" stroke={outlineColor} strokeWidth={1.2} strokeLinecap="round" />
      ))}
      <text x="100" y="307" textAnchor="middle" fontSize="7" fontFamily="monospace"
        fill={isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.14)"} style={{ userSelect: "none" }}>
        {side.toUpperCase()}
      </text>
    </svg>
  );
}

/* ══════════════════════════════════════════════════════════════
   STAT CHIP ROW
══════════════════════════════════════════════════════════════ */
function StatRow({ fingers, data, hovered, onHover, flip, isDark }: {
  fingers: FingerDef[]; data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
  flip?: boolean; isDark: boolean;
}) {
  const main = fingers.filter((f) => f.code !== "lt" && f.code !== "rt");
  const ordered = flip ? [...main].reverse() : main;
  return (
    <div className={cn("flex gap-1", flip ? "flex-row-reverse" : "flex-row")}>
      {ordered.map((f) => {
        const d = data[f.code];
        const hasData = !!d && d.count > 0;
        const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
        const isHov = hovered === f.code;
        return (
          <div key={f.code}
            className="flex flex-col items-center rounded px-1.5 py-1 border min-w-[38px] transition-all duration-150"
            style={{
              borderColor: isHov && hasData ? heat.strokeHeat : "var(--border)",
              background: isHov && hasData ? (isDark ? heat.darkFill : heat.lightFill) : "transparent",
              boxShadow: isHov && hasData ? `0 0 10px ${heat.glow}44` : "none",
              cursor: "default",
            }}
            onMouseEnter={() => onHover(f.code)}
            onMouseLeave={() => onHover(null)}
          >
            <span className="font-mono font-semibold tabular-nums leading-none"
              style={{ fontSize: 10, color: hasData ? heat.strokeHeat : "var(--muted-foreground)" }}>
              {hasData ? Math.round(d!.avgMs) : "—"}
            </span>
            <span className="text-[7px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[f.code].replace("L. ", "").replace("R. ", "").slice(0, 3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   DETAIL PILL (heatmap tab)
══════════════════════════════════════════════════════════════ */
function DetailPill({ code, d, isDark }: { code: FingerCode; d: FingerData | undefined; isDark: boolean }) {
  const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
  if (!d || d.count === 0) return null;
  return (
    <div className="flex items-center gap-4 rounded-lg px-4 py-2.5 text-xs font-mono border flex-wrap animate-in fade-in duration-150"
      style={{
        borderColor: heat.strokeHeat + "40",
        background: isDark ? heat.darkFill : heat.lightFill,
        boxShadow: `0 0 20px ${heat.glow}15`,
      }}
    >
      <span className="font-semibold" style={{ color: heat.strokeHeat }}>{FINGER_LABELS[code]}</span>
      <span className="text-muted-foreground/60">
        Avg: <span style={{ color: heat.strokeHeat }}>{Math.round(d.avgMs)}ms</span>
      </span>
      <span className="text-muted-foreground/60">
        Acc: <span className={cn(d.errorRate < 0.05 ? "text-emerald-400" : d.errorRate < 0.15 ? "text-yellow-400" : "text-red-400")}>
          {((1 - d.errorRate) * 100).toFixed(1)}%
        </span>
      </span>
      <span className="text-muted-foreground/60">
        Keystrokes: <span className="text-foreground/60">{d.count.toLocaleString()}</span>
      </span>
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
        const h = getHeat(ms, 0);
        return (
          <div key={l} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm border"
              style={{ background: isDark ? h.darkFill : h.lightFill, borderColor: h.strokeHeat + "80" }} />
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
  early, recent, hovered, onHover,
}: {
  early: Record<string, FingerData>; recent: Record<string, FingerData>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void;
}) {
  const allMs = (ALL_FINGERS as FingerCode[]).flatMap((f) => [
    early[f]?.avgMs ?? 0, recent[f]?.avgMs ?? 0,
  ]).filter(Boolean);
  const maxMs = Math.max(...allMs, 1);

  function deltaInfo(delta: number) {
    if (Math.abs(delta) < 10)
      return { color: "#6b7280", icon: <Minus size={10} />, label: `±${Math.abs(Math.round(delta))}ms` };
    if (delta < 0)
      return { color: "#4ade80", icon: <TrendingUp size={10} />, label: `−${Math.abs(Math.round(delta))}ms` };
    return { color: "#f87171", icon: <TrendingDown size={10} />, label: `+${Math.round(delta)}ms` };
  }

  const LEFT_ORDER:  FingerCode[] = ["lp","lr","lm","li","lt"];
  const RIGHT_ORDER: FingerCode[] = ["rt","ri","rm","rr","rp"];

  function Row({ code }: { code: FingerCode }) {
    const e = early[code], r = recent[code];
    if (!e && !r) return null;
    const earlyMs = e?.avgMs ?? 0, recentMs = r?.avgMs ?? 0;
    const delta = deltaInfo(recentMs - earlyMs);
    const isHov = hovered === code;
    const heat = getHeat(recentMs, r?.errorRate ?? 0);

    return (
      <div
        className={cn("flex items-center gap-2.5 px-2 py-1.5 rounded transition-colors cursor-default", isHov && "bg-white/[0.03]")}
        onMouseEnter={() => onHover(code)}
        onMouseLeave={() => onHover(null)}
      >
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
                style={{ width:`${(recentMs/maxMs)*100}%`, background:heat.strokeHeat,
                  boxShadow:isHov ? `0 0 6px ${heat.glow}80` : "none", transition:"width 0.7s ease" }} />
            </div>
          )}
        </div>
        <div className="flex items-center gap-0.5 font-mono text-[10px] w-[62px] justify-end shrink-0"
          style={{ color: delta.color }}>
          {delta.icon}
          <span>{delta.label}</span>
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

/* ══════════════════════════════════════════════════════════════
   MAIN EXPORT
══════════════════════════════════════════════════════════════ */
export function ProgressiveFingerHeatmap() {
  const [apiData, setApiData]   = useState<ApiResponse | null>(null);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState<"heatmap"|"growth">("heatmap");
  const [hovered, setHovered]   = useState<FingerCode | null>(null);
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

  const lData = Object.fromEntries(LEFT_FINGERS.map((f) => [f.code, apiData?.current[f.code]]));
  const rData = Object.fromEntries(RIGHT_FINGERS.map((f) => [f.code, apiData?.current[f.code]]));

  return (
    <div className="border border-border rounded-lg p-5 flex flex-col gap-5">

      {/* ── Header ── */}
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
              const h = getHeat(apiData!.current[worstFinger]?.avgMs??0, apiData!.current[worstFinger]?.errorRate??0);
              return (
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
                  style={{ color:h.strokeHeat, borderColor:h.strokeHeat+"40", background: isDark ? h.darkFill : h.lightFill }}>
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

      {/* ── Tab bar ── */}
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

      {/* ── Content ── */}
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
          <div className="flex items-end justify-center gap-8 overflow-x-auto py-2">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG fingers={LEFT_FINGERS} palmPath={L_PALM} webs={L_WEBS} side="left"
                data={lData} hovered={hovered} onHover={setHovered} isDark={isDark} />
              <StatRow fingers={LEFT_FINGERS} data={lData} hovered={hovered} onHover={setHovered} isDark={isDark} />
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG fingers={RIGHT_FINGERS} palmPath={R_PALM} webs={R_WEBS} side="right"
                data={rData} hovered={hovered} onHover={setHovered} isDark={isDark} />
              <StatRow fingers={RIGHT_FINGERS} data={rData} hovered={hovered} onHover={setHovered} flip isDark={isDark} />
            </div>
          </div>

          {hovered && <DetailPill code={hovered} d={apiData!.current[hovered]} isDark={isDark} />}

          <div className="flex items-center justify-between gap-4">
            <Legend isDark={isDark} />
            {!hovered && (
              <span className="text-[9px] font-mono text-muted-foreground/25">hover a finger</span>
            )}
          </div>
        </>
      ) : (
        <GrowthTab early={apiData!.early} recent={apiData!.recent} hovered={hovered} onHover={setHovered} />
      )}
    </div>
  );
}
