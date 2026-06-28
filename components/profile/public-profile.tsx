"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Zap, Target, Flame, Trophy, Code2, Briefcase, GraduationCap, ExternalLink, Share2, Check, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ModeBest {
  mode: string;
  bestWpm: number;
  count: number;
}

interface WpmPoint {
  wpm: number;
  date: string;
}

interface PublicProfileData {
  username: string;
  persona: "coder" | "office" | "school";
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  avgWpm: number;
  bestWpm: number;
  avgAccuracy: number;
  wpmTrend: WpmPoint[];
  modeBests: ModeBest[];
}

const PERSONA_ICON = {
  coder:  Code2,
  office: Briefcase,
  school: GraduationCap,
} as const;

const PERSONA_LABEL = {
  coder:  "Developer",
  office: "Office Professional",
  school: "Learner",
} as const;

const MODE_LABELS: Record<string, string> = {
  code: "Code", academic: "Academic", casual: "Casual",
  syntax: "Syntax", custom: "Custom", topic: "Topic",
  interview: "Interview", compose: "Compose", quote: "Quotes",
  lesson: "Lesson", office: "Office",
};

// ── Micro sparkline ─────────────────────────────────────────────
function Sparkline({ points }: { points: WpmPoint[] }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(0);
  const H = 64;

  useEffect(() => {
    if (!svgRef.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(svgRef.current);
    setW(svgRef.current.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  if (points.length < 2 || w === 0) {
    return <svg ref={svgRef} width="100%" height={H} />;
  }

  const wpms  = points.map(p => p.wpm);
  const min   = Math.max(0, Math.min(...wpms) - 5);
  const max   = Math.max(...wpms) + 5;
  const range = max - min || 1;

  const tx = (i: number) => (i / (points.length - 1)) * w;
  const ty = (wpm: number) => H - ((wpm - min) / range) * H;

  const coords = points.map((p, i) => ({ x: tx(i), y: ty(p.wpm) }));
  let path = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const dx = (coords[i + 1].x - coords[i].x) * 0.4;
    path += ` C ${coords[i].x + dx} ${coords[i].y}, ${coords[i + 1].x - dx} ${coords[i + 1].y}, ${coords[i + 1].x} ${coords[i + 1].y}`;
  }
  const fill = `${path} L ${coords[coords.length - 1].x} ${H} L 0 ${H} Z`;

  return (
    <svg ref={svgRef} width="100%" height={H} style={{ display: "block" }}>
      <defs>
        <linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fill} fill="url(#spark-grad)" />
      <path d={path} fill="none" stroke="#6366f1" strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  );
}

// ── Main component ──────────────────────────────────────────────
export function PublicProfile({ data }: { data: PublicProfileData }) {
  const [copied, setCopied] = useState(false);
  const PersonaIcon = PERSONA_ICON[data.persona] ?? Code2;

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${data.username} on KairoKey`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* ignore */ }
  };

  // Initials avatar
  const initials = data.username
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? "")
    .join("") || "?";

  return (
    <div className="container-main py-10 md:py-16 max-w-2xl mx-auto flex flex-col gap-8">

      {/* ── Header card ───────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card/80 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {/* Avatar */}
        <div className="w-16 h-16 rounded-xl border border-border bg-muted flex items-center justify-center font-display font-bold text-2xl shrink-0">
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">{data.username}</h1>
          <div className="flex items-center gap-1.5 mt-1 text-sm text-muted-foreground">
            <PersonaIcon size={13} />
            <span>{PERSONA_LABEL[data.persona]}</span>
          </div>
          {data.currentStreak > 0 && (
            <div className="flex items-center gap-1 mt-2 text-xs font-mono text-amber-400">
              <Flame size={11} />
              {data.currentStreak}-day streak
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            id="profile-share"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="gap-1.5"
          >
            {copied ? <Check size={12} /> : <Share2 size={12} />}
            {copied ? "Copied!" : "Share"}
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/certificate" id="profile-certificate">
              <Award size={12} /> Certificate
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/race" id="profile-challenge">
              <ExternalLink size={12} /> Challenge
            </Link>
          </Button>
        </div>
      </div>

      {/* ── Stats grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: <Zap size={14} />,    label: "Best WPM",    value: data.bestWpm,         color: "#6366f1" },
          { icon: <Target size={14} />, label: "Avg Accuracy",value: `${data.avgAccuracy}%`,color: "#22c55e" },
          { icon: <Trophy size={14} />, label: "Sessions",    value: data.totalSessions,    color: "#f59e0b" },
          { icon: <Flame size={14} />,  label: "Best Streak", value: data.longestStreak,    color: "#f97316" },
        ].map(stat => (
          <div key={stat.label} className="rounded-lg border border-border bg-card/60 p-4 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground" style={{ color: stat.color }}>
              {stat.icon}
              <span className="font-mono">{stat.label}</span>
            </div>
            <div className="font-mono font-bold text-xl tabular-nums">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* ── WPM trend sparkline ───────────────────────────────── */}
      {data.wpmTrend.length >= 3 && (
        <div className="rounded-xl border border-border bg-card/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="eyebrow">WPM Trend</span>
            <span className="text-xs font-mono text-muted-foreground">
              last {data.wpmTrend.length} sessions
            </span>
          </div>
          <Sparkline points={data.wpmTrend} />
          <div className="flex justify-between mt-2">
            <span className="text-[10px] font-mono text-muted-foreground">oldest</span>
            <span className="text-[10px] font-mono text-muted-foreground">latest</span>
          </div>
        </div>
      )}

      {/* ── Mode bests ────────────────────────────────────────── */}
      {data.modeBests.length > 0 && (
        <div>
          <span className="eyebrow mb-4 block">Best WPM by Mode</span>
          <div className="flex flex-col gap-3">
            {data.modeBests.map(({ mode, bestWpm, count }) => (
              <div key={mode} className="rounded-lg border border-border bg-card/60 px-4 py-3 flex items-center gap-3">
                <div className="flex-1 flex items-center gap-2">
                  <span className="font-mono text-sm font-medium">
                    {MODE_LABELS[mode] ?? mode}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">
                    {count} sessions
                  </span>
                </div>
                <span className="font-mono font-bold text-lg tabular-nums text-primary">
                  {bestWpm} WPM
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Footer ────────────────────────────────────────────── */}
      <div className="text-center text-xs font-mono text-muted-foreground pt-4 border-t border-border">
        Typing profile on{" "}
        <Link href="/" className="underline underline-offset-2 hover:text-foreground">
          KairoKey
        </Link>
      </div>
    </div>
  );
}
