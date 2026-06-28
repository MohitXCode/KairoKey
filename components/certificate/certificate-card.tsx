"use client";

import React, { useRef, useState } from "react";
import { Download, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CertificateCardProps {
  name:          string;
  wpm:           number;
  accuracy:      number;
  mode:          string;
  sessionDate:   string;
  totalSessions: number;
  longestStreak: number;
}

// Tier based on WPM
function getSpeedTier(wpm: number): { tier: string; color: string; desc: string } {
  if (wpm >= 120) return { tier: "Grand Master",   color: "#a78bfa", desc: "Elite typist" };
  if (wpm >= 100) return { tier: "Master",          color: "#f59e0b", desc: "Exceptional speed" };
  if (wpm >= 80)  return { tier: "Advanced",        color: "#34d399", desc: "Above average" };
  if (wpm >= 60)  return { tier: "Proficient",      color: "#60a5fa", desc: "Solid typing skills" };
  if (wpm >= 40)  return { tier: "Intermediate",    color: "#94a3b8", desc: "Growing fast" };
  return            { tier: "Beginner",             color: "#6b7280", desc: "Just getting started" };
}

// Mode display name
const MODE_NAMES: Record<string, string> = {
  code: "Code", academic: "Academic", casual: "Casual",
  syntax: "Syntax", custom: "Custom", topic: "Topic Research",
  interview: "Interview Sim", compose: "Compose",
  quote: "Quotes", lesson: "Lesson", office: "Office",
};

export function CertificateCard({
  name, wpm, accuracy, mode, sessionDate, totalSessions, longestStreak,
}: CertificateCardProps) {
  const certRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { tier, color, desc } = getSpeedTier(wpm);
  const date = new Date(sessionDate).toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  // ── Download as PNG using Canvas API ────────────────────────
  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);

    try {
      const W = 900, H = 620;
      const canvas = document.createElement("canvas");
      canvas.width  = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d")!;

      // Background
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, W, H);

      // Outer border
      ctx.strokeStyle = "#27272a";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, W - 24, H - 24);

      // Inner accent border
      ctx.strokeStyle = color + "40";
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, W - 40, H - 40);

      // Corner decorations
      const corners = [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]];
      corners.forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      });

      // KAIROKEY wordmark
      ctx.font = "bold 14px monospace";
      ctx.fillStyle = color;
      ctx.letterSpacing = "4px";
      ctx.fillText("KAIROKEY", W / 2 - 48, 70);

      // Tier badge
      ctx.font = "bold 13px monospace";
      ctx.fillStyle = color + "cc";
      const tierText = `— ${tier.toUpperCase()} —`;
      ctx.fillText(tierText, W / 2 - ctx.measureText(tierText).width / 2, 100);

      // "This certifies that"
      ctx.font = "16px serif";
      ctx.fillStyle = "#71717a";
      ctx.letterSpacing = "1px";
      const certText = "This certifies that";
      ctx.fillText(certText, W / 2 - ctx.measureText(certText).width / 2, 155);

      // Name
      ctx.font = "bold 44px serif";
      ctx.fillStyle = "#fafafa";
      ctx.letterSpacing = "0px";
      const nameText = name;
      ctx.fillText(nameText, W / 2 - ctx.measureText(nameText).width / 2, 220);

      // "has demonstrated a typing speed of"
      ctx.font = "15px serif";
      ctx.fillStyle = "#71717a";
      const descLine = "has demonstrated a typing speed of";
      ctx.fillText(descLine, W / 2 - ctx.measureText(descLine).width / 2, 265);

      // WPM
      ctx.font = "bold 88px monospace";
      ctx.fillStyle = color;
      const wpmText = `${wpm}`;
      ctx.fillText(wpmText, W / 2 - ctx.measureText(wpmText).width / 2 - 30, 370);

      // WPM label
      ctx.font = "bold 22px monospace";
      ctx.fillStyle = "#a1a1aa";
      ctx.fillText("WPM", W / 2 + ctx.measureText(wpmText).width / 2 - 20, 370);

      // Accuracy + mode
      ctx.font = "14px monospace";
      ctx.fillStyle = "#52525b";
      const statLine = `${accuracy}% accuracy · ${MODE_NAMES[mode] ?? mode} mode`;
      ctx.fillText(statLine, W / 2 - ctx.measureText(statLine).width / 2, 405);

      // Divider
      ctx.beginPath();
      ctx.moveTo(80, 435); ctx.lineTo(W - 80, 435);
      ctx.strokeStyle = "#27272a";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Stats row
      const stats = [
        `🔥 ${longestStreak}-day streak`,
        `📋 ${totalSessions} sessions`,
        `📅 ${date}`,
      ];
      ctx.font = "12px monospace";
      ctx.fillStyle = "#52525b";
      const statW = (W - 160) / stats.length;
      stats.forEach((s, i) => {
        const tx = 80 + statW * i + statW / 2 - ctx.measureText(s).width / 2;
        ctx.fillText(s, tx, 465);
      });

      // Footer
      ctx.font = "11px monospace";
      ctx.fillStyle = "#3f3f46";
      ctx.fillText("kairokey.com", W / 2 - 36, H - 30);

      // Trigger download
      const link = document.createElement("a");
      link.download = `kairokey-certificate-${name.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Certificate download failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  // ── Share link ────────────────────────────────────────────────
  const handleShare = async () => {
    const text = `I just typed ${wpm} WPM with ${accuracy}% accuracy on KairoKey! 🚀\nhttps://kairokey.com/certificate`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch { /* ignore */ }
  };

  return (
    <div className="flex flex-col gap-6 items-center">
      {/* Certificate card */}
      <div
        ref={certRef}
        className="relative w-full max-w-3xl border border-border rounded-lg bg-card overflow-hidden"
        style={{ aspectRatio: "900/620" }}
      >
        {/* Corner accent dots */}
        {[["top-5 left-5"], ["top-5 right-5"], ["bottom-5 left-5"], ["bottom-5 right-5"]].map(([pos], i) => (
          <div key={i} className={`absolute ${pos} w-2 h-2 rounded-full`} style={{ background: color }} />
        ))}

        {/* Inner accent border */}
        <div
          className="absolute inset-3 rounded border pointer-events-none"
          style={{ borderColor: color + "30" }}
        />

        <div className="flex flex-col items-center justify-center h-full gap-3 px-8 text-center">
          {/* Wordmark */}
          <div className="font-mono text-xs tracking-[0.3em] font-bold" style={{ color }}>
            KAIROKEY
          </div>

          {/* Tier */}
          <div className="font-mono text-xs tracking-[0.2em]" style={{ color: color + "cc" }}>
            — {tier.toUpperCase()} —
          </div>

          {/* Certification text */}
          <p className="text-muted-foreground text-sm mt-2">This certifies that</p>

          {/* Name */}
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-foreground">{name}</h2>

          <p className="text-muted-foreground text-sm">has demonstrated a typing speed of</p>

          {/* WPM */}
          <div className="flex items-end gap-2 my-1">
            <span
              className="font-mono font-bold leading-none"
              style={{ fontSize: "clamp(4rem, 12vw, 6rem)", color }}
            >
              {wpm}
            </span>
            <span className="font-mono font-bold text-xl text-muted-foreground mb-3">WPM</span>
          </div>

          <p className="text-xs text-muted-foreground font-mono">
            {accuracy}% accuracy &middot; {MODE_NAMES[mode] ?? mode} mode
          </p>

          {/* Divider */}
          <div className="w-3/4 border-t border-border my-2" />

          {/* Stats row */}
          <div className="flex items-center gap-6 text-xs text-muted-foreground font-mono">
            <span>🔥 {longestStreak}-day streak</span>
            <span>📋 {totalSessions} sessions</span>
            <span>📅 {date}</span>
          </div>

          {/* Footer */}
          <p className="text-[10px] text-muted-foreground/40 font-mono mt-2">
            kairokey.com
          </p>
        </div>
      </div>

      {/* Action buttons */}
      {wpm > 0 ? (
        <div className="flex items-center gap-3">
          <Button onClick={handleDownload} disabled={downloading} className="gap-2">
            <Download size={14} />
            {downloading ? "Generating…" : "Download PNG"}
          </Button>
          <Button variant="outline" onClick={handleShare} className="gap-2">
            {copied ? <Check size={14} className="text-emerald-400" /> : <Share2 size={14} />}
            {copied ? "Copied!" : "Copy share text"}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Complete at least one session to generate your certificate.
        </p>
      )}
    </div>
  );
}
