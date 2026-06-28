"use client";

import React, { useState } from "react";
import { Download, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CertificateCardProps {
  name:          string;
  wpm:           number;
  accuracy:      number;
  totalSessions: number;
  longestStreak: number;
}

// ── KairoKey design tokens — LIGHT MODE (:root in globals.css) ──
// oklch(0.985 0.002 90) ≈ #faf9f6 — warm off-white background
// oklch(0.12 0.01 60)   ≈ #1a1714 — dark charcoal foreground
// oklch(1 0 0)          = #ffffff  — card surface
// oklch(0.88 0.01 90)   ≈ #d8d4ce — warm light border
// oklch(0.45 0.02 60)   ≈ #6b6560 — muted foreground
const T = {
  bg:      "#faf9f6",   // --background light (warm off-white)
  card:    "#ffffff",   // --card light
  fg:      "#1a1714",   // --foreground light (warm charcoal)
  muted:   "#6b6560",   // --muted-foreground light
  subtle:  "#9a948e",   // slightly lighter muted
  dimmed:  "#b0aba5",   // very light muted
  border:  "#d8d4ce",   // --border light
  border2: "#e8e4e0",   // even lighter border / dividers
};

// ── Tier ────────────────────────────────────────────────────────
function getTier(wpm: number): { tier: string; accent: string } {
  if (wpm >= 120) return { tier: "Grand Master",  accent: "#a78bfa" }; // violet
  if (wpm >= 100) return { tier: "Master",         accent: "#fbbf24" }; // amber
  if (wpm >= 80)  return { tier: "Advanced",       accent: "#34d399" }; // emerald
  if (wpm >= 60)  return { tier: "Proficient",     accent: "#60a5fa" }; // blue
  if (wpm >= 40)  return { tier: "Intermediate",   accent: "#9ca3af" }; // slate
  return            { tier: "Beginner",            accent: "#6b7280" }; // gray
}

// ── Motivational message ─────────────────────────────────────────
function getMessage(wpm: number, accuracy: number, sessions: number): string {
  if (wpm >= 120)
    return `Fewer than 1% of typists ever reach ${wpm} WPM consistently. Across ${sessions} sessions, this recipient has demonstrated extraordinary precision — a rare combination of speed and accuracy that stands as a genuine competitive advantage.`;
  if (wpm >= 100)
    return `Breaking 100 WPM places this recipient firmly in expert territory. With ${accuracy}% average accuracy, speed and precision reinforce one another — a skill refined across ${sessions} dedicated sessions.`;
  if (wpm >= 80)
    return `At ${wpm} WPM, this recipient outpaces the vast majority of knowledge workers. Typing fluency at this level reduces cognitive friction, freeing mental bandwidth for the ideas behind every keystroke.`;
  if (wpm >= 60)
    return `${wpm} WPM with ${accuracy}% average accuracy marks a highly proficient communicator — well above the professional average, built across ${sessions} consistent sessions that compound into genuine mastery.`;
  if (wpm >= 40)
    return `${sessions} sessions of consistent practice at ${wpm} WPM demonstrates the discipline that separates those who improve from those who plateau. The foundations of mastery are clearly established.`;
  return `${sessions} sessions completed. Consistency is the single greatest predictor of improvement — every session building toward something greater on KairoKey.`;
}

// ── Canvas helpers ───────────────────────────────────────────────
function rrect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(" ");
  let line = "";
  const lines: string[] = [];
  for (const word of words) {
    const test = line + word + " ";
    if (ctx.measureText(test).width > maxWidth && line !== "") {
      lines.push(line.trim());
      line = word + " ";
    } else {
      line = test;
    }
  }
  lines.push(line.trim());
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
  return lines.length;
}

// Exact Lucide Keyboard icon drawn on canvas
function drawNavLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const boxSize = 44, br = 4;

  // Logo box — in light mode navbar uses bg-primary = dark charcoal on light bg
  rrect(ctx, cx - boxSize / 2, cy - boxSize / 2, boxSize, boxSize, br);
  ctx.fillStyle = T.fg;     // dark charcoal — same as bg-primary in light mode
  ctx.fill();
  ctx.strokeStyle = T.fg;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Lucide Keyboard icon at scale
  const scale = 20 / 24;
  const ox = cx - 10, oy = cy - 10;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = T.bg;   // light off-white icon on dark box
  ctx.lineWidth = 2 / scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Keyboard body
  ctx.beginPath();
  ctx.roundRect(2, 4, 20, 16, 2);
  ctx.stroke();

  // Key dots
  [[8,8],[12,8],[16,8],[8,12],[12,12],[16,12]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = T.bg;   // light icon on dark box
    ctx.fill();
  });

  // Spacebar
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.lineTo(16, 16);
  ctx.strokeStyle = T.bg;
  ctx.lineWidth = 2 / scale;
  ctx.stroke();

  ctx.restore();
}

function drawStamp(ctx: CanvasRenderingContext2D, cx: number, cy: number, accent: string) {
  const r = 58;

  // Faint fill
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = accent + "0a";
  ctx.fill();

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = accent + "60";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner dashed ring
  ctx.beginPath();
  ctx.arc(cx, cy, r - 11, 0, Math.PI * 2);
  ctx.strokeStyle = accent + "30";
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Circular text
  const arcText = "·  KAIROKEY  ·  CERTIFIED  ·  KAIROKEY  ·";
  const arcR = r - 5;
  ctx.font = "bold 8px monospace";
  ctx.fillStyle = accent + "80";
  ctx.textAlign = "left";
  arcText.split("").forEach((char, i) => {
    const angle = (i / arcText.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + arcR * Math.cos(angle), cy + arcR * Math.sin(angle));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });

  // Center content
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Tiny keyboard icon at center
  const iconScale = 12 / 24;
  ctx.save();
  ctx.translate(cx - 6, cy - 16);
  ctx.scale(iconScale, iconScale);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2 / iconScale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.roundRect(2, 4, 20, 16, 2);
  ctx.stroke();
  ctx.restore();

  ctx.font = `bold 11px monospace`;
  ctx.fillStyle = accent;
  ctx.fillText("CERTIFIED", cx, cy + 6);
  ctx.font = "9px monospace";
  ctx.fillStyle = accent + "80";
  ctx.fillText(new Date().getFullYear().toString(), cx, cy + 20);

  ctx.textBaseline = "alphabetic";
}

function drawSignature(ctx: CanvasRenderingContext2D, x: number, baseY: number) {
  // Italic name (simulated with serif italic)
  ctx.font = "italic 17px 'Instrument Serif', Georgia, serif";
  ctx.fillStyle = T.muted;
  ctx.textAlign = "left";
  ctx.fillText("Mohit Kumar", x, baseY);

  // Thin line below
  ctx.beginPath();
  ctx.moveTo(x, baseY + 6);
  ctx.lineTo(x + 155, baseY + 6);
  ctx.strokeStyle = T.border2;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Role text
  ctx.font = "10px 'JetBrains Mono', monospace";
  ctx.fillStyle = T.subtle;
  ctx.fillText("Founder, KairoKey", x, baseY + 22);
}

// ── Main component ───────────────────────────────────────────────
export function CertificateCard({
  name, wpm, accuracy, totalSessions, longestStreak,
}: CertificateCardProps) {
  const [copied, setCopied]           = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { tier, accent }  = getTier(wpm);
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
  const aiMessage = getMessage(wpm, accuracy, totalSessions);

  // ── Canvas download ─────────────────────────────────────────────
  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const W = 1080, H = 720;
      const canvas = document.createElement("canvas");
      canvas.width  = W * 2; // 2× for retina
      canvas.height = H * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(2, 2);

      // ── Background ─────────────────────────────────────────────
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      // Card surface (slightly lighter inset)
      rrect(ctx, 20, 20, W - 40, H - 40, 4);
      ctx.fillStyle = T.card;
      ctx.fill();

      // ── Outer border ────────────────────────────────────────────
      rrect(ctx, 20, 20, W - 40, H - 40, 4);
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Accent top line
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.lineTo(W - 20, 20);
      ctx.strokeStyle = accent + "60";
      ctx.lineWidth = 2;
      ctx.stroke();

      // ── Logo group (centered) ────────────────────────────────────
      // Measure "KairoKey" in display font
      ctx.font = "bold 18px 'Instrument Serif', Georgia, serif";
      const txtW   = ctx.measureText("KairoKey").width;
      const boxSz  = 44;
      const gap    = 12;
      const grpW   = boxSz + gap + txtW;
      const grpX   = W / 2 - grpW / 2;
      const logoY  = 62;

      drawNavLogo(ctx, grpX + boxSz / 2, logoY);

      ctx.font = "bold 18px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.fg;
      ctx.textAlign = "left";
      ctx.fillText("KairoKey", grpX + boxSz + gap, logoY + 6);
      ctx.textAlign = "center";

      // ── Thin separator ───────────────────────────────────────────
      ctx.beginPath();
      ctx.moveTo(60, 92);
      ctx.lineTo(W - 60, 92);
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── CERTIFICATE OF ACHIEVEMENT ──────────────────────────────
      ctx.font = "bold 26px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.fg;
      ctx.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 128);

      // Tier badge (mono, accent color)
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.fillStyle = accent;
      ctx.fillText(`— ${tier.toUpperCase()} —`, W / 2, 150);

      // ── "This is to certify that" ────────────────────────────────
      ctx.font = "italic 14px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.subtle;
      ctx.fillText("This is to certify that", W / 2, 185);

      // ── Name ─────────────────────────────────────────────────────
      ctx.font = "bold 54px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.fg;
      ctx.fillText(name, W / 2, 258);

      // Short accent underline
      const nameW = ctx.measureText(name).width;
      ctx.beginPath();
      ctx.moveTo(W / 2 - Math.min(nameW, 300) / 2, 268);
      ctx.lineTo(W / 2 + Math.min(nameW, 300) / 2, 268);
      ctx.strokeStyle = accent + "50";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // ── "maintains an average typing speed of" ───────────────────
      ctx.font = "italic 14px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.subtle;
      ctx.fillText("maintains an average typing speed of", W / 2, 295);

      // ── WPM — precisely centered group ───────────────────────────
      ctx.font = `bold 88px 'JetBrains Mono', monospace`;
      const wpmStr = `${wpm}`;
      const numW   = ctx.measureText(wpmStr).width;
      ctx.font = `bold 26px 'JetBrains Mono', monospace`;
      const lblW   = ctx.measureText(" WPM").width;
      const grpWpm = numW + lblW;
      const wpmGX  = W / 2 - grpWpm / 2;

      ctx.font = `bold 88px 'JetBrains Mono', monospace`;
      ctx.fillStyle = accent;
      ctx.textAlign = "left";
      ctx.fillText(wpmStr, wpmGX, 388);

      ctx.font = `bold 26px 'JetBrains Mono', monospace`;
      ctx.fillStyle = T.muted;
      ctx.fillText(" WPM", wpmGX + numW, 372);
      ctx.textAlign = "center";

      // ── Accuracy + sessions ──────────────────────────────────────
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.subtle;
      ctx.fillText(
        `${accuracy}% average accuracy  ·  ${totalSessions} sessions completed`,
        W / 2, 420
      );

      // ── AI message ───────────────────────────────────────────────
      ctx.font = "italic 13px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.subtle;
      wrapText(ctx, aiMessage, W / 2, 450, 840, 22);

      // ── Divider ──────────────────────────────────────────────────
      ctx.beginPath();
      ctx.moveTo(60, 512);
      ctx.lineTo(W - 60, 512);
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── Stats row ────────────────────────────────────────────────
      const stats = [
        `🔥 ${longestStreak}-day best streak`,
        `📋 ${totalSessions} sessions`,
        `📅 ${today}`,
      ];
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.dimmed;
      const sW = (W - 120) / stats.length;
      stats.forEach((s, i) => ctx.fillText(s, 60 + sW * i + sW / 2, 538));

      // ── Signature ────────────────────────────────────────────────
      drawSignature(ctx, 72, 614);

      // ── Stamp ────────────────────────────────────────────────────
      drawStamp(ctx, W - 120, 608, accent);

      // ── Footer ───────────────────────────────────────────────────
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.border2;
      ctx.textAlign = "center";
      ctx.fillText("kairokey.space", W / 2, H - 22);

      // ── Trigger download (2× canvas → same size file) ────────────
      const link    = document.createElement("a");
      link.download = `kairokey-certificate-${name.replace(/\s+/g, "-")}.png`;
      link.href     = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Certificate download failed:", err);
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const text = `I average ${wpm} WPM with ${accuracy}% accuracy on KairoKey! 🚀\nhttps://kairokey.space/certificate`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch { /* ignore */ }
  };

  const { accent: previewAccent } = getTier(wpm);

  return (
    <div className="flex flex-col gap-6 items-center w-full">
      {/* ── Preview — KairoKey light design DNA ───────────────── */}
      <div
        className="relative w-full max-w-4xl rounded border overflow-hidden"
        style={{
          background: T.card,
          borderColor: T.border,
          aspectRatio: "1080/720",
        }}
      >
        {/* Top accent line */}
        <div
          className="absolute top-0 left-0 right-0 h-0.5"
          style={{ background: previewAccent + "60" }}
        />

        <div className="flex flex-col items-center justify-center h-full gap-2 px-10 text-center py-6">
          {/* Logo — exact navbar match */}
          <div className="flex items-center gap-3 mb-2">
            {/* Logo box — dark primary (#1a1714) with light icon = exact navbar on light bg */}
            <div
              className="w-7 h-7 rounded-sm flex items-center justify-center"
              style={{ background: T.fg, border: `1px solid ${T.fg}` }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke={T.bg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <circle cx="8"  cy="8"  r="0.5" fill={T.bg} stroke="none"/>
                <circle cx="12" cy="8"  r="0.5" fill={T.bg} stroke="none"/>
                <circle cx="16" cy="8"  r="0.5" fill={T.bg} stroke="none"/>
                <circle cx="8"  cy="12" r="0.5" fill={T.bg} stroke="none"/>
                <circle cx="12" cy="12" r="0.5" fill={T.bg} stroke="none"/>
                <circle cx="16" cy="12" r="0.5" fill={T.bg} stroke="none"/>
                <line x1="8" y1="16" x2="16" y2="16"/>
              </svg>
            </div>
            <span className="font-display text-lg tracking-tight" style={{ color: T.fg }}>
              KairoKey
            </span>
          </div>

          {/* Thin divider */}
          <div className="w-full h-px mb-1" style={{ background: T.border }} />

          {/* Title */}
          <p className="font-display font-bold text-sm tracking-widest" style={{ color: T.fg }}>
            CERTIFICATE OF ACHIEVEMENT
          </p>
          <p className="font-mono text-[10px] tracking-widest" style={{ color: previewAccent }}>
            — {tier.toUpperCase()} —
          </p>

          <p className="font-display italic text-xs mt-1" style={{ color: T.subtle }}>
            This certifies that
          </p>

          <h2 className="font-display text-3xl md:text-4xl font-bold" style={{ color: T.fg }}>
            {name}
          </h2>

          <p className="font-display italic text-xs" style={{ color: T.subtle }}>
            maintains an average typing speed of
          </p>

          {/* WPM */}
          <div className="flex items-end gap-1.5">
            <span
              className="font-mono font-bold leading-none"
              style={{ fontSize: "clamp(3rem, 9vw, 5rem)", color: previewAccent }}
            >
              {wpm}
            </span>
            <span className="font-mono font-bold text-base mb-1.5" style={{ color: T.muted }}>
              WPM
            </span>
          </div>

          <p className="font-mono text-[10px]" style={{ color: T.subtle }}>
            {accuracy}% avg accuracy · {totalSessions} sessions
          </p>

          <p className="font-display italic text-[10px] max-w-xl leading-relaxed mt-0.5" style={{ color: T.subtle }}>
            {aiMessage.slice(0, 150)}…
          </p>

          {/* Divider */}
          <div className="w-full h-px my-1" style={{ background: T.border }} />

          {/* Stats */}
          <div className="flex items-center gap-6 font-mono text-[10px]" style={{ color: T.dimmed }}>
            <span>🔥 {longestStreak}-day streak</span>
            <span>📋 {totalSessions} sessions</span>
            <span>📅 {today}</span>
          </div>

          <p className="font-mono text-[9px] mt-1" style={{ color: T.dimmed }}>
            kairokey.space
          </p>
        </div>
      </div>

      {/* Buttons */}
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
