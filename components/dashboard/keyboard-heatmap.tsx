"use client";

import React, { useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Loader2, RefreshCw, Keyboard } from "lucide-react";
import type { KeyStats } from "@/lib/key-stats";

// ── QWERTY layout ──────────────────────────────────────────────
const ROWS = [
  ["q","w","e","r","t","y","u","i","o","p"],
  ["a","s","d","f","g","h","j","k","l",";"],
  ["z","x","c","v","b","n","m",",","."],
] as const;

function errorColor(rate: number): { bg: string; border: string; text: string } {
  if (rate === 0) return { bg: "hsl(142 76% 12%)", border: "hsl(142 76% 25%)", text: "hsl(142 76% 60%)" };
  if (rate < 0.05) return { bg: "hsl(142 60% 10%)", border: "hsl(142 60% 22%)", text: "hsl(142 60% 52%)" };
  if (rate < 0.10) return { bg: "hsl(85 55% 11%)",  border: "hsl(85 55% 24%)",  text: "hsl(85 55% 55%)" };
  if (rate < 0.20) return { bg: "hsl(45 90% 11%)",  border: "hsl(45 90% 28%)",  text: "hsl(45 90% 55%)" };
  if (rate < 0.30) return { bg: "hsl(25 90% 11%)",  border: "hsl(25 90% 30%)",  text: "hsl(25 90% 58%)" };
  return           { bg: "hsl(0 90% 12%)",   border: "hsl(0 90% 32%)",   text: "hsl(0 90% 62%)" };
}

function noDataColor() {
  return { bg: "transparent", border: "hsl(var(--border))", text: "hsl(var(--muted-foreground))" };
}

function latencyColor(ms: number): string {
  if (ms === 0)    return "hsl(var(--muted-foreground))";
  if (ms < 100)    return "hsl(142 76% 60%)";
  if (ms < 180)    return "hsl(85 55% 55%)";
  if (ms < 280)    return "hsl(45 90% 55%)";
  if (ms < 400)    return "hsl(25 90% 58%)";
  return "hsl(0 90% 62%)";
}

// ── Fixed tooltip — escapes card overflow clipping for edge keys ─
function KeyTip({ char, stats, x, y }: { char: string; stats: KeyStats; x: number; y: number }) {
  return (
    <div
      className="fixed z-50 pointer-events-none bg-card border border-border rounded px-2.5 py-1.5 text-[10px] font-mono shadow-lg whitespace-nowrap"
      style={{ left: x + 12, top: y - 8 }}
    >
      <div className="font-bold text-xs mb-0.5 uppercase tracking-wide text-center">
        {char === ";" ? "semi" : char}
      </div>
      <div className="flex flex-col gap-0.5 text-muted-foreground">
        <span>
          Accuracy:{" "}
          <span className={cn(
            "font-semibold",
            stats.errorRate < 0.05 ? "text-emerald-400" :
            stats.errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
          )}>
            {((1 - stats.errorRate) * 100).toFixed(0)}%
          </span>
        </span>
        <span>Avg delay: <span className="text-foreground">{stats.avgLatMs}ms</span></span>
        <span>{stats.hits} hits / {stats.misses} misses</span>
      </div>
    </div>
  );
}

interface KeyCellProps {
  char: string;
  stats?: KeyStats;
  hasData: boolean;
  onTip: (tip: { char: string; stats: KeyStats; x: number; y: number } | null) => void;
}

function KeyCell({ char, stats, hasData, onTip }: KeyCellProps) {
  const [hovered, setHovered] = useState(false);

  const style = stats
    ? errorColor(stats.errorRate)
    : hasData
    ? noDataColor()
    : noDataColor();

  return (
    <div style={{ minWidth: 36 }}>
      <div
        className="w-9 h-9 rounded flex flex-col items-center justify-center cursor-default border transition-all duration-200 text-center select-none"
        style={{
          background: style.bg,
          borderColor: style.border,
          color: style.text,
          boxShadow: hovered && stats ? `0 0 8px ${style.border}` : undefined,
        }}
        onMouseEnter={(e) => { setHovered(true); if (stats) onTip({ char, stats, x: e.clientX, y: e.clientY }); }}
        onMouseMove={(e)  => { if (stats) onTip({ char, stats, x: e.clientX, y: e.clientY }); }}
        onMouseLeave={() => { setHovered(false); onTip(null); }}
      >
        <span className="font-mono font-semibold text-xs leading-none">{char}</span>
        {stats && (
          <span
            className="font-mono text-[8px] leading-none mt-0.5 tabular-nums"
            style={{ color: latencyColor(stats.avgLatMs) }}
          >
            {stats.avgLatMs}ms
          </span>
        )}
      </div>
              {char === ";" ? "semi" : char}
            </div>
            <div className="flex flex-col gap-0.5 text-muted-foreground">
              <span>
                Accuracy:{" "}
                <span className={cn(
                  "font-semibold",
                  stats.errorRate < 0.05 ? "text-emerald-400" :
                  stats.errorRate < 0.15 ? "text-yellow-400" : "text-red-400"
                )}>
                  {((1 - stats.errorRate) * 100).toFixed(0)}%
                </span>
              </span>
              <span>Avg delay: <span className="text-foreground">{stats.avgLatMs}ms</span></span>
              <span>{stats.hits} hits / {stats.misses} misses</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Legend ─────────────────────────────────────────────────────
function Legend() {
  const items = [
    { label: "Perfect",  rate: 0 },
    { label: "Good",     rate: 0.07 },
    { label: "Fair",     rate: 0.15 },
    { label: "Weak",     rate: 0.25 },
    { label: "Poor",     rate: 0.35 },
  ];
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-[10px] text-muted-foreground font-mono mr-1">Error rate:</span>
      {items.map(({ label, rate }) => {
        const style = errorColor(rate);
        return (
          <div key={label} className="flex items-center gap-1">
            <div
              className="w-3 h-3 rounded-sm border"
              style={{ background: style.bg, borderColor: style.border }}
            />
            <span className="text-[10px] text-muted-foreground font-mono">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────
export function KeyboardHeatmap() {
  const [stats, setStats]     = useState<KeyStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasData, setHasData] = useState(false);
  const [tip, setTip]         = useState<{ char: string; stats: KeyStats; x: number; y: number } | null>(null);

  const statsMap = React.useMemo(() => {
    const m: Record<string, KeyStats> = {};
    for (const s of stats) m[s.char] = s;
    return m;
  }, [stats]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/key-heatmap");
      if (!res.ok) throw new Error("failed");
      const json = await res.json() as { stats: KeyStats[] };
      setStats(json.stats ?? []);
      setHasData((json.stats ?? []).length > 0);
    } catch {
      setStats([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const INDENT = [0, 18, 36]; // px offset per row (stagger QWERTY layout)

  return (
    <div className="border border-border rounded bg-card p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Keyboard size={14} className="text-muted-foreground" />
          <span className="eyebrow">Keyboard Heatmap</span>
          {hasData && (
            <span className="text-[10px] text-muted-foreground font-mono">
              last 10 sessions
            </span>
          )}
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
        </div>
      ) : !hasData ? (
        <div className="text-center py-6">
          <p className="text-xs text-muted-foreground">Complete some sessions to see your key heatmap.</p>
        </div>
      ) : (
        <>
          {/* Keyboard rows */}
          <div className="flex flex-col gap-1.5 items-start overflow-x-auto pb-1">
            {ROWS.map((row, ri) => (
              <div
                key={ri}
                className="flex gap-1.5"
                style={{ marginLeft: INDENT[ri] }}
              >
                {row.map((char) => (
                  <KeyCell
                    key={char}
                    char={char}
                    stats={statsMap[char]}
                    hasData={hasData}
                    onTip={setTip}
                  />
                ))}
              </div>
            ))}
            {/* Spacebar */}
            <div style={{ marginLeft: 54 }}>
              <div
                className="h-6 rounded border flex items-center justify-center font-mono text-[10px] text-muted-foreground"
                style={{ width: 200, ...noDataColor(), background: noDataColor().bg, borderColor: noDataColor().border }}
              >
                space
              </div>
            </div>
          </div>

          <Legend />
        </>
      )}

      {/* Fixed tooltip — rendered at root level to escape card overflow */}
      {tip && <KeyTip {...tip} />}
    </div>
  );
}
