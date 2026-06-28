"use client";

import React, { useRef, useState } from "react";
import { Download, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CertificateCardProps {
  name:          string;
  wpm:           number;
  accuracy:      number;
  totalSessions: number;
  longestStreak: number;
}

// Tier based on average WPM
function getSpeedTier(wpm: number): { tier: string; color: string } {
  if (wpm >= 120) return { tier: "Grand Master", color: "#a78bfa" };
  if (wpm >= 100) return { tier: "Master",        color: "#f59e0b" };
  if (wpm >= 80)  return { tier: "Advanced",      color: "#34d399" };
  if (wpm >= 60)  return { tier: "Proficient",    color: "#60a5fa" };
  if (wpm >= 40)  return { tier: "Intermediate",  color: "#94a3b8" };
  return            { tier: "Beginner",           color: "#6b7280" };
}

export function CertificateCard({
  name, wpm, accuracy, totalSessions, longestStreak,
}: CertificateCardProps) {
  const [copied, setCopied]         = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { tier, color } = getSpeedTier(wpm);

  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  // ── Download as PNG via Canvas ───────────────────────────────
  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);

    try {
      const W = 900, H = 620;
      const canvas  = document.createElement("canvas");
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

      // Corner dots
      [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      });

      // ── KAIROKEY wordmark ──────────────────────────────────────
      ctx.font = "bold 14px monospace";
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.fillText("KAIROKEY", W / 2, 70);

      // ── Tier ──────────────────────────────────────────────────
      ctx.font = "bold 12px monospace";
      ctx.fillStyle = color + "cc";
      ctx.fillText(`— ${tier.toUpperCase()} —`, W / 2, 98);

      // ── "This certifies that" ──────────────────────────────────
      ctx.font = "15px serif";
      ctx.fillStyle = "#71717a";
      ctx.fillText("This certifies that", W / 2, 150);

      // ── Name ──────────────────────────────────────────────────
      ctx.font = "bold 48px serif";
      ctx.fillStyle = "#fafafa";
      ctx.fillText(name, W / 2, 215);

      // ── "maintains an average typing speed of" ─────────────────
      ctx.font = "15px serif";
      ctx.fillStyle = "#71717a";
      ctx.fillText("maintains an average typing speed of", W / 2, 258);

      // ── WPM number + label — no overlap fix ───────────────────
      // Step 1: measure the number at its actual large font size
      ctx.font = "bold 92px monospace";
      const wpmStr = `${wpm}`;
      const numW   = ctx.measureText(wpmStr).width;

      // Step 2: measure " WPM" label at its actual small font size
      ctx.font = "bold 24px monospace";
      const labelStr = " WPM";
      const labelW   = ctx.measureText(labelStr).width;

      // Step 3: total width — center the whole group
      const groupW  = numW + labelW;
      const groupX  = W / 2 - groupW / 2;

      // Step 4: draw number (baseline y = 368)
      ctx.font = "bold 92px monospace";
      ctx.fillStyle = color;
      ctx.textAlign = "left";
      ctx.fillText(wpmStr, groupX, 368);

      // Step 5: draw " WPM" — align baseline slightly above number bottom
      ctx.font = "bold 24px monospace";
      ctx.fillStyle = "#a1a1aa";
      ctx.fillText(labelStr, groupX + numW, 358);

      // Reset to center for remaining text
      ctx.textAlign = "center";

      // ── Accuracy line ──────────────────────────────────────────
      ctx.font = "13px monospace";
      ctx.fillStyle = "#52525b";
      ctx.fillText(`${accuracy}% average accuracy · ${totalSessions} sessions`, W / 2, 402);

      // ── Divider ────────────────────────────────────────────────
      ctx.beginPath();
      ctx.moveTo(80, 432);
      ctx.lineTo(W - 80, 432);
      ctx.strokeStyle = "#27272a";
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── Stats row ──────────────────────────────────────────────
      const stats = [
        `🔥 ${longestStreak}-day streak`,
        `📅 ${today}`,
      ];
      ctx.font = "12px monospace";
      ctx.fillStyle = "#52525b";
      const statW = (W - 160) / stats.length;
      stats.forEach((s, i) => {
        const tx = 80 + statW * i + statW / 2;
        ctx.fillText(s, tx, 462);
      });

      // ── Footer ────────────────────────────────────────────────
      ctx.font = "11px monospace";
      ctx.fillStyle = "#3f3f46";
      ctx.fillText("kairokey.space", W / 2, H - 30);

      // Trigger download
      const link      = document.createElement("a");
      link.download   = `kairokey-certificate-${name.replace(/\s+/g, "-")}.png`;
      link.href       = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Certificate download failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  // ── Copy share text ────────────────────────────────────────────
  const handleShare = async () => {
    const text = `I average ${wpm} WPM with ${accuracy}% accuracy on KairoKey! 🚀\nhttps://kairokey.space/certificate`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch { /* ignore */ }
  };

  return (
    <div className="flex flex-col gap-6 items-center">
      {/* ── Certificate preview ─────────────────────────────── */}
      <div
        className="relative w-full max-w-3xl border border-border rounded-lg bg-card overflow-hidden"
        style={{ aspectRatio: "900/620" }}
      >
        {/* Corner accent dots */}
        {(["top-5 left-5", "top-5 right-5", "bottom-5 left-5", "bottom-5 right-5"] as const).map((pos, i) => (
          <div key={i} className={`absolute ${pos} w-2 h-2 rounded-full`} style={{ background: color }} />
        ))}

        {/* Inner accent border */}
        <div
          className="absolute inset-3 rounded border pointer-events-none"
          style={{ borderColor: color + "30" }}
        />

        <div className="flex flex-col items-center justify-center h-full gap-2 px-8 text-center">
          {/* Wordmark */}
          <div className="font-mono text-xs tracking-[0.3em] font-bold" style={{ color }}>
            KAIROKEY
          </div>

          {/* Tier */}
          <div className="font-mono text-xs tracking-[0.2em]" style={{ color: color + "cc" }}>
            — {tier.toUpperCase()} —
          </div>

          <p className="text-muted-foreground text-sm mt-2">This certifies that</p>

          <h2 className="font-serif text-4xl md:text-5xl font-bold text-foreground">{name}</h2>

          <p className="text-muted-foreground text-sm">maintains an average typing speed of</p>

          {/* WPM — flex layout, no overlap */}
          <div className="flex items-end gap-1.5 my-1">
            <span
              className="font-mono font-bold leading-none"
              style={{ fontSize: "clamp(3.5rem, 11vw, 5.5rem)", color }}
            >
              {wpm}
            </span>
            <span className="font-mono font-bold text-lg text-muted-foreground mb-2">WPM</span>
          </div>

          <p className="text-xs text-muted-foreground font-mono">
            {accuracy}% average accuracy &middot; {totalSessions} sessions
          </p>

          {/* Divider */}
          <div className="w-3/4 border-t border-border my-2" />

          {/* Stats */}
          <div className="flex items-center gap-6 text-xs text-muted-foreground font-mono">
            <span>🔥 {longestStreak}-day streak</span>
            <span>📅 {today}</span>
          </div>

          <p className="text-[10px] text-muted-foreground/40 font-mono mt-1">
            kairokey.space
          </p>
        </div>
      </div>

      {/* ── Action buttons ───────────────────────────────────── */}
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
