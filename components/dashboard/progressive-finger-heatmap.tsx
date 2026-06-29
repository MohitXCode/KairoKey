"use client";

/**
 * ProgressiveFingerHeatmap — Dashboard component
 *
 * Same anatomical hand illustration as FingerHeatmap but powered
 * by aggregated multi-session data. Includes an "Early vs Recent"
 * growth comparison tab.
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
   HEAT SCALE
══════════════════════════════════════════════════════════════ */
function getHeat(avgMs: number, errorRate: number) {
  const s = avgMs + errorRate * 160;
  if (!avgMs)  return { fill: "#13131a", stroke: "#252532", glow: "transparent", label: "—"   };
  if (s < 120) return { fill: "#0c4a6e", stroke: "#38bdf8", glow: "#38bdf8",    label: "Fast" };
  if (s < 190) return { fill: "#052e16", stroke: "#4ade80", glow: "#22c55e",    label: "Good" };
  if (s < 290) return { fill: "#451a03", stroke: "#fcd34d", glow: "#f59e0b",    label: "Fair" };
  if (s < 400) return { fill: "#431407", stroke: "#fb923c", glow: "#f97316",    label: "Slow" };
  return         { fill: "#3b0d0d", stroke: "#f87171", glow: "#ef4444",    label: "Weak" };
}

/* ══════════════════════════════════════════════════════════════
   FINGER SHAPE — organic bezier, local coords (base 0,0 → tip 0,-h)
══════════════════════════════════════════════════════════════ */
function makeFingerPath(h: number, w: number): string {
  const hw = w / 2, hk = hw * 1.07, ht = hw * 0.84, r = ht;
  return [
    `M ${-hw} 0`,
    `C ${-hw} ${-h*.14} ${-hk} ${-h*.28} ${-hk} ${-h*.47}`,
    `C ${-hk} ${-h*.65} ${-ht} ${-h*.72} ${-ht} ${-(h-r)}`,
    `A ${r} ${r} 0 0 1 ${ht} ${-(h-r)}`,
    `C ${ht} ${-h*.72} ${hk} ${-h*.65} ${hk} ${-h*.47}`,
    `C ${hk} ${-h*.28} ${hw} ${-h*.14} ${hw} 0`,
    `Z`,
  ].join(" ");
}

/* ══════════════════════════════════════════════════════════════
   SPECS
══════════════════════════════════════════════════════════════ */
interface Spec { code: FingerCode; cx: number; by: number; h: number; w: number; tilt: number }

const LEFT: Spec[] = [
  { code: "lp", cx: 22,  by: 148, h: 74,  w: 17, tilt: -10  },
  { code: "lr", cx: 50,  by: 145, h: 92,  w: 21, tilt: -3   },
  { code: "lm", cx: 80,  by: 140, h: 102, w: 23, tilt:  2   },
  { code: "li", cx: 109, by: 144, h: 88,  w: 21, tilt:  6   },
  { code: "lt", cx: 128, by: 168, h: 50,  w: 24, tilt:  152 },
];
const RIGHT: Spec[] = [
  { code: "rt", cx: 32,  by: 168, h: 50,  w: 24, tilt:  208 },
  { code: "ri", cx: 51,  by: 144, h: 88,  w: 21, tilt: -6   },
  { code: "rm", cx: 80,  by: 140, h: 102, w: 23, tilt: -2   },
  { code: "rr", cx: 110, by: 145, h: 92,  w: 21, tilt:  3   },
  { code: "rp", cx: 138, by: 148, h: 74,  w: 17, tilt:  10  },
];

/* ══════════════════════════════════════════════════════════════
   PALM PATHS (same as session results version)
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
   FINGER ELEMENT
══════════════════════════════════════════════════════════════ */
function FingerEl({
  spec, d, isHov, anyHov, onHover,
}: {
  spec: Spec; d: FingerData | undefined;
  isHov: boolean; anyHov: boolean;
  onHover: (c: FingerCode | null) => void;
}) {
  const hasData = !!d && d.count > 0;
  const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
  const body = makeFingerPath(spec.h, spec.w);
  const hw = spec.w / 2, ht = hw * 0.84, r = ht;
  const nailCy = -(spec.h - r * 0.92);
  const nailRx = ht * 0.80, nailRy = ht * 0.65;
  const k1y = -(spec.h * 0.37), k2y = -(spec.h * 0.63);
  const kRx = hw * 0.70, kRy = 2.4;

  return (
    <g
      transform={`translate(${spec.cx} ${spec.by}) rotate(${spec.tilt})`}
      onMouseEnter={() => onHover(spec.code)}
      onMouseLeave={() => onHover(null)}
      style={{ cursor: hasData ? "pointer" : "default" }}
    >
      {isHov && hasData && (
        <path d={body} fill={heat.glow} opacity={0.22} style={{ filter: "blur(14px)" }} />
      )}
      <path
        d={body}
        fill={hasData ? heat.fill : "#13131a"}
        stroke={hasData ? heat.stroke : "#222230"}
        strokeWidth={hasData ? (isHov ? 2.2 : 1.6) : 0.8}
        style={{ transition: "opacity 0.15s, stroke-width 0.12s", opacity: anyHov && !isHov ? 0.32 : 1 }}
      />
      {hasData && (
        <>
          <ellipse cx={0} cy={k1y} rx={kRx} ry={kRy} fill="none" stroke="white" strokeWidth={0.8} opacity={0.13} />
          <ellipse cx={0} cy={k2y} rx={kRx} ry={kRy} fill="none" stroke="white" strokeWidth={0.8} opacity={0.13} />
        </>
      )}
      {hasData && (
        <ellipse cx={0} cy={nailCy} rx={nailRx} ry={nailRy}
          fill="#0a0a12" stroke={heat.stroke} strokeWidth={1} opacity={0.82} />
      )}
      {hasData && (
        <ellipse cx={nailRx * -0.24} cy={nailCy - nailRy * 0.36}
          rx={nailRx * 0.30} ry={nailRy * 0.28}
          fill="white" opacity={isHov ? 0.26 : 0.10}
          style={{ transition: "opacity 0.15s" }}
        />
      )}
      {hasData && spec.h >= 80 && (
        <>
          <text x={0} y={-(spec.h * 0.50) + 5}
            textAnchor="middle" fontSize={8.5} fontFamily="monospace" fontWeight="600"
            fill={heat.stroke} opacity={isHov ? 1 : 0.78}
            style={{ userSelect: "none", transition: "opacity 0.15s" }}
          >{Math.round(d!.avgMs)}ms</text>
          <text x={0} y={-(spec.h * 0.50) + 16}
            textAnchor="middle" fontSize={7} fontFamily="monospace"
            fill={heat.stroke} opacity={0.50} style={{ userSelect: "none" }}
          >{((1 - (d?.errorRate ?? 0)) * 100).toFixed(0)}%</text>
        </>
      )}
    </g>
  );
}

/* ══════════════════════════════════════════════════════════════
   HAND SVG
══════════════════════════════════════════════════════════════ */
function HandSVG({
  specs, palmPath, side, data, hovered, onHover,
}: {
  specs: Spec[]; palmPath: string; side: "left" | "right";
  data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null;
  onHover: (c: FingerCode | null) => void;
}) {
  return (
    <svg viewBox="0 0 160 220" width={160} height={220}
      aria-label={`${side} hand`} style={{ overflow: "visible" }}>
      <path d={palmPath} fill="#111118" stroke="#1e1e2c" strokeWidth={1.2} />
      {specs.map((spec) => (
        <FingerEl key={spec.code} spec={spec} d={data[spec.code]}
          isHov={hovered === spec.code} anyHov={hovered !== null} onHover={onHover} />
      ))}
      <text x="80" y="218" textAnchor="middle" fontSize="7" fontFamily="monospace"
        fill="#2a2a3a" style={{ userSelect: "none" }}>{side.toUpperCase()}</text>
    </svg>
  );
}

/* ══════════════════════════════════════════════════════════════
   STAT CHIP ROW
══════════════════════════════════════════════════════════════ */
function StatRow({ specs, data, hovered, onHover, flip }: {
  specs: Spec[]; data: Record<string, FingerData | undefined>;
  hovered: FingerCode | null; onHover: (c: FingerCode | null) => void; flip?: boolean;
}) {
  const main = specs.filter((s) => Math.abs(s.tilt) <= 90);
  const ordered = flip ? [...main].reverse() : main;
  return (
    <div className={cn("flex gap-1", flip ? "flex-row-reverse" : "flex-row")}>
      {ordered.map((spec) => {
        const d = data[spec.code];
        const hasData = !!d && d.count > 0;
        const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
        const isHov = hovered === spec.code;
        return (
          <div key={spec.code}
            className="flex flex-col items-center rounded px-1.5 py-1 border min-w-[36px]"
            style={{
              borderColor: isHov && hasData ? heat.stroke : "#252530",
              background: isHov && hasData ? heat.fill : "#0f0f13",
              boxShadow: isHov && hasData ? `0 0 10px ${heat.glow}55` : "none",
              transition: "all 0.15s ease", cursor: "default",
            }}
            onMouseEnter={() => onHover(spec.code)}
            onMouseLeave={() => onHover(null)}
          >
            <span className="font-mono font-semibold tabular-nums leading-none"
              style={{ fontSize: 10, color: hasData ? heat.stroke : "#333" }}>
              {hasData ? Math.round(d!.avgMs) : "—"}
            </span>
            <span className="text-[7px] font-mono text-muted-foreground/40 mt-0.5 leading-none">
              {FINGER_LABELS[spec.code].replace("L. ","").replace("R. ","").slice(0,3)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   HOVER DETAIL PILL
══════════════════════════════════════════════════════════════ */
function DetailPill({ code, d }: { code: FingerCode; d: FingerData | undefined }) {
  const heat = getHeat(d?.avgMs ?? 0, d?.errorRate ?? 0);
  if (!d || d.count === 0) return null;
  return (
    <div className="flex items-center gap-4 rounded-lg px-4 py-2.5 text-xs font-mono border flex-wrap animate-in fade-in duration-150"
      style={{ borderColor: heat.stroke+"40", background: heat.fill, boxShadow: `0 0 20px ${heat.glow}15` }}
    >
      <span className="font-semibold" style={{ color: heat.stroke }}>{FINGER_LABELS[code]}</span>
      <span className="text-muted-foreground/60">Avg: <span style={{ color: heat.stroke }}>{Math.round(d.avgMs)}ms</span></span>
      <span className="text-muted-foreground/60">
        Acc: <span className={cn(d.errorRate < 0.05 ? "text-emerald-400" : d.errorRate < 0.15 ? "text-yellow-400" : "text-red-400")}>
          {((1 - d.errorRate) * 100).toFixed(1)}%
        </span>
      </span>
      <span className="text-muted-foreground/60">Keystrokes: <span className="text-white/60">{d.count.toLocaleString()}</span></span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LEGEND
══════════════════════════════════════════════════════════════ */
function Legend() {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-widest">Speed</span>
      {[{label:"Fast",ms:80},{label:"Good",ms:155},{label:"Fair",ms:240},{label:"Slow",ms:350},{label:"Weak",ms:500}]
        .map(({ label, ms }) => {
          const h = getHeat(ms, 0);
          return (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm border" style={{ background:h.fill, borderColor:h.stroke+"80" }} />
              <span className="text-[9px] font-mono text-muted-foreground/50">{label}</span>
            </div>
          );
        })}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   GROWTH TAB — Early vs Recent progress bars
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

  function deltaInfo(deltaMs: number) {
    if (Math.abs(deltaMs) < 10)
      return { color: "#6b7280", icon: <Minus size={10} />, label: `±${Math.abs(Math.round(deltaMs))}ms` };
    if (deltaMs < 0)
      return { color: "#4ade80", icon: <TrendingUp size={10} />, label: `−${Math.abs(Math.round(deltaMs))}ms` };
    return { color: "#f87171", icon: <TrendingDown size={10} />, label: `+${Math.round(deltaMs)}ms` };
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
                style={{
                  width: `${(recentMs/maxMs)*100}%`,
                  background: heat.stroke,
                  boxShadow: isHov ? `0 0 6px ${heat.glow}80` : "none",
                  transition: "width 0.7s ease",
                }} />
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
  const [tab, setTab]           = useState<"heatmap" | "growth">("heatmap");
  const [hovered, setHovered]   = useState<FingerCode | null>(null);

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

  const hasData    = !!apiData && apiData.sessionCount > 0;
  const hasGrowth  = hasData &&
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

  const lData = Object.fromEntries(LEFT.map((s) => [s.code, apiData?.current[s.code]]));
  const rData = Object.fromEntries(RIGHT.map((s) => [s.code, apiData?.current[s.code]]));

  return (
    <div className="border border-border rounded-lg p-5 flex flex-col gap-5" style={{ background:"#09090d" }}>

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
                  style={{ color:h.stroke, borderColor:h.stroke+"40", background:h.fill }}>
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
          {/* Two-hand SVG diagram */}
          <div className="flex items-end justify-center gap-10 overflow-x-auto py-1">
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG specs={LEFT} palmPath={L_PALM} side="left"
                data={lData} hovered={hovered} onHover={setHovered} />
              <StatRow specs={LEFT} data={lData} hovered={hovered} onHover={setHovered} />
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <HandSVG specs={RIGHT} palmPath={R_PALM} side="right"
                data={rData} hovered={hovered} onHover={setHovered} />
              <StatRow specs={RIGHT} data={rData} hovered={hovered} onHover={setHovered} flip />
            </div>
          </div>

          {hovered && <DetailPill code={hovered} d={apiData!.current[hovered]} />}

          <div className="flex items-center justify-between gap-4">
            <Legend />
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
