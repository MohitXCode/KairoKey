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

// ── Tier ────────────────────────────────────────────────────────
function getTier(wpm: number): { tier: string; color: string; dark: string } {
  if (wpm >= 120) return { tier: "Grand Master",  color: "#7c3aed", dark: "#5b21b6" };
  if (wpm >= 100) return { tier: "Master",         color: "#b45309", dark: "#92400e" };
  if (wpm >= 80)  return { tier: "Advanced",       color: "#047857", dark: "#065f46" };
  if (wpm >= 60)  return { tier: "Proficient",     color: "#1d4ed8", dark: "#1e3a8a" };
  if (wpm >= 40)  return { tier: "Intermediate",   color: "#374151", dark: "#1f2937" };
  return            { tier: "Beginner",            color: "#6b7280", dark: "#4b5563" };
}

// ── Motivational message (rule-based, instant) ──────────────────
function getMessage(wpm: number, accuracy: number, sessions: number): string {
  if (wpm >= 120) {
    return `Fewer than 1% of typists ever reach ${wpm} WPM consistently. Across ${sessions} sessions, this recipient has demonstrated extraordinary precision — a rare combination of speed and accuracy that stands as a genuine competitive advantage in any professional context.`;
  }
  if (wpm >= 100) {
    return `Breaking 100 WPM places this recipient firmly in expert territory. With ${accuracy}% average accuracy, speed and precision reinforce one another — a skill refined across ${sessions} dedicated sessions of committed practice.`;
  }
  if (wpm >= 80) {
    return `At ${wpm} WPM, this recipient outpaces the vast majority of knowledge workers. Typing fluency at this level reduces cognitive friction — freeing mental bandwidth for the ideas behind every keystroke across ${sessions} sessions.`;
  }
  if (wpm >= 60) {
    return `${wpm} WPM with ${accuracy}% average accuracy marks a highly proficient communicator. Well above the professional average, built across ${sessions} consistent sessions — each one compounding into genuine mastery.`;
  }
  if (wpm >= 40) {
    return `${sessions} sessions of consistent practice at ${wpm} WPM demonstrate the discipline that separates those who improve from those who plateau. The foundations of typing mastery are clearly and firmly established.`;
  }
  return `${sessions} sessions completed. Consistency is the single greatest predictor of improvement, and this recipient has demonstrated exactly that commitment — every session building toward something greater.`;
}

// ── Canvas helpers ─────────────────────────────────────────────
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

function drawKeyLogo(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number
) {
  // ── Exactly replicates the navbar logo ─────────────────────
  // Dark square background (matches bg-primary in navbar)
  const boxSize = 46;
  const br = 6;
  rrect(ctx, cx - boxSize / 2, cy - boxSize / 2, boxSize, boxSize, br);
  ctx.fillStyle = "#18181b"; // zinc-900 / bg-primary dark
  ctx.fill();
  ctx.strokeStyle = "#3f3f46"; // border-border
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ── Lucide Keyboard icon (24×24 viewbox → scaled to ~22px) ──
  // Source: lucide.dev/icons/keyboard
  // Viewbox: 0 0 24 24  →  scale to fit inside the 46px box
  const scale = 22 / 24;
  const ox = cx - 11; // left offset
  const oy = cy - 11; // top offset

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle   = "none";
  ctx.lineWidth   = 2 / scale;
  ctx.lineCap     = "round";
  ctx.lineJoin    = "round";

  // Keyboard body
  ctx.beginPath();
  ctx.roundRect(2, 4, 20, 16, 2);
  ctx.stroke();

  // Key dots — top row
  const dots = [[8, 8], [12, 8], [16, 8], [8, 12], [12, 12], [16, 12]];
  dots.forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  });

  // Spacebar
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.lineTo(16, 16);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2 / scale;
  ctx.stroke();

  ctx.restore();
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, accentColor: string
) {
  const r = 62;

  // Fill circle (faint)
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = accentColor + "08";
  ctx.fill();

  // Outer circle
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner circle
  ctx.beginPath();
  ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Circular text
  const arcText = "· KAIROKEY · CERTIFIED · KAIROKEY ·";
  const arcR = r - 6;
  ctx.font = "bold 8.5px monospace";
  ctx.fillStyle = accentColor;
  ctx.textAlign = "left";
  arcText.split("").forEach((char, i) => {
    const angle = (i / arcText.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx + arcR * Math.cos(angle), cy + arcR * Math.sin(angle));
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });

  // Star + Year
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "24px serif";
  ctx.fillStyle = accentColor;
  ctx.fillText("★", cx, cy - 10);
  ctx.font = `bold 11px monospace`;
  ctx.fillText(new Date().getFullYear().toString(), cx, cy + 12);
  ctx.textBaseline = "alphabetic";
}

function drawSignature(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, accentColor: string
) {
  // Signature line
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 160, y);
  ctx.strokeStyle = "#9ca3af";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Signature text (italic serif simulates handwriting)
  ctx.font = "italic 18px serif";
  ctx.fillStyle = "#374151";
  ctx.textAlign = "left";
  ctx.fillText("Mohit Kumar", x, y - 12);

  // Role
  ctx.font = "10px monospace";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("Founder, KairoKey", x, y + 14);
}

// ── Main component ─────────────────────────────────────────────
export function CertificateCard({
  name, wpm, accuracy, totalSessions, longestStreak,
}: CertificateCardProps) {
  const [copied, setCopied]           = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { tier, color, dark } = getTier(wpm);
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
  const aiMessage = getMessage(wpm, accuracy, totalSessions);

  // ── Canvas download ────────────────────────────────────────────
  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const W = 1080, H = 780;
      const canvas   = document.createElement("canvas");
      canvas.width   = W;
      canvas.height  = H;
      const ctx      = canvas.getContext("2d")!;

      // ── Background ─────────────────────────────────────────────
      ctx.fillStyle = "#fffef8";
      ctx.fillRect(0, 0, W, H);

      // ── Subtle grain texture (horizontal lines) ─────────────────
      ctx.strokeStyle = "rgba(0,0,0,0.018)";
      ctx.lineWidth = 1;
      for (let yy = 0; yy < H; yy += 4) {
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
      }

      // ── Borders ────────────────────────────────────────────────
      // Outer thick
      ctx.strokeStyle = "#1a1a2e";
      ctx.lineWidth = 4;
      ctx.strokeRect(16, 16, W - 32, H - 32);
      // Gold inner
      ctx.strokeStyle = "#c9a84c";
      ctx.lineWidth = 1;
      ctx.strokeRect(26, 26, W - 52, H - 52);

      // ── Corner ornaments ────────────────────────────────────────
      const corners = [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]];
      corners.forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#c9a84c"; ctx.fill();
        // Small cross lines
        ctx.strokeStyle = "#c9a84c"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx - 6, cy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 6, cy); ctx.lineTo(cx + 14, cy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, cy + 6); ctx.lineTo(cx, cy + 14); ctx.stroke();
      });

      // ── Logo ────────────────────────────────────────────────────
      // Draw centered: icon box + "KairoKey" text
      // Measure text first to compute group width
      // ── Logo: icon box + "KairoKey" text — centered as a group ──
      ctx.font = "bold 20px sans-serif";
      const logoTxtW   = ctx.measureText("KairoKey").width;
      const iconSize   = 46;
      const logoGap    = 12;
      const logoTotalW = iconSize + logoGap + logoTxtW;
      const logoLeft   = W / 2 - logoTotalW / 2;
      // Draw the dark icon box centered on its own midpoint
      drawKeyLogo(ctx, logoLeft + iconSize / 2, 82);
      // Draw "KairoKey" text to the right of the icon
      ctx.font = "bold 20px sans-serif";
      ctx.fillStyle = "#18181b";
      ctx.textAlign = "left";
      ctx.fillText("KairoKey", logoLeft + iconSize + logoGap, 82 + 7);
      ctx.textAlign = "center";


      // ── Decorative title line ────────────────────────────────────
      ctx.font = "bold 22px serif";
      ctx.fillStyle = "#1a1a2e";
      ctx.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 158);

      // Gold divider under title
      ctx.strokeStyle = "#c9a84c";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(W / 2 - 200, 168); ctx.lineTo(W / 2 + 200, 168); ctx.stroke();

      // ── Tier badge ───────────────────────────────────────────────
      ctx.font = "bold 11px monospace";
      ctx.fillStyle = dark;
      ctx.fillText(`— ${tier.toUpperCase()} —`, W / 2, 188);

      // ── "This is to certify that" ───────────────────────────────
      ctx.font = "italic 15px serif";
      ctx.fillStyle = "#6b7280";
      ctx.fillText("This is to certify that", W / 2, 225);

      // ── Name ─────────────────────────────────────────────────────
      ctx.font = "bold 52px serif";
      ctx.fillStyle = "#111827";
      ctx.fillText(name, W / 2, 298);

      // Decorative underline under name
      const nameW = ctx.measureText(name).width;
      ctx.strokeStyle = color + "60";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - nameW / 2, 308);
      ctx.lineTo(W / 2 + nameW / 2, 308);
      ctx.stroke();

      // ── "maintains an average..." ────────────────────────────────
      ctx.font = "italic 15px serif";
      ctx.fillStyle = "#6b7280";
      ctx.fillText("maintains an average typing speed of", W / 2, 338);

      // ── WPM — measure separately to avoid overlap ─────────────────
      ctx.font = "bold 88px monospace";
      const wpmStr = `${wpm}`;
      const numW   = ctx.measureText(wpmStr).width;
      ctx.font = "bold 26px monospace";
      const lblW   = ctx.measureText(" WPM").width;
      const grpW   = numW + lblW;
      const grpX   = W / 2 - grpW / 2;

      // Number
      ctx.font = "bold 88px monospace";
      ctx.fillStyle = color;
      ctx.textAlign = "left";
      ctx.fillText(wpmStr, grpX, 418);

      // WPM label (raised)
      ctx.font = "bold 26px monospace";
      ctx.fillStyle = dark + "cc";
      ctx.fillText(" WPM", grpX + numW, 402);

      ctx.textAlign = "center";

      // ── Accuracy + sessions ─────────────────────────────────────
      ctx.font = "13px monospace";
      ctx.fillStyle = "#6b7280";
      ctx.fillText(
        `${accuracy}% average accuracy  ·  ${totalSessions} sessions completed`,
        W / 2, 445
      );

      // ── AI message ───────────────────────────────────────────────
      ctx.font = "italic 13.5px serif";
      ctx.fillStyle = "#4b5563";
      wrapText(ctx, aiMessage, W / 2, 476, 820, 22);

      // ── Horizontal rule ──────────────────────────────────────────
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(60, 540); ctx.lineTo(W - 60, 540); ctx.stroke();

      // ── Stats row ────────────────────────────────────────────────
      const stats = [
        `🔥 ${longestStreak}-day best streak`,
        `📋 ${totalSessions} sessions`,
        `📅 ${today}`,
      ];
      ctx.font = "12px monospace";
      ctx.fillStyle = "#9ca3af";
      const sW = (W - 120) / stats.length;
      stats.forEach((s, i) => ctx.fillText(s, 60 + sW * i + sW / 2, 568));

      // ── Signature (bottom left) ───────────────────────────────────
      drawSignature(ctx, 80, 660, color);

      // ── Stamp (bottom right) ──────────────────────────────────────
      drawStamp(ctx, W - 130, 645, color);

      // ── Footer ───────────────────────────────────────────────────
      ctx.font = "10px monospace";
      ctx.fillStyle = "#d1d5db";
      ctx.textAlign = "center";
      ctx.fillText("kairokey.space", W / 2, H - 28);

      // Trigger download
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

  // ── Share ──────────────────────────────────────────────────────
  const handleShare = async () => {
    const text = `I average ${wpm} WPM with ${accuracy}% accuracy on KairoKey! 🚀\nhttps://kairokey.space/certificate`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch { /* ignore */ }
  };

  const { color: previewColor } = getTier(wpm);

  return (
    <div className="flex flex-col gap-6 items-center">
      {/* ── Preview card (dark mode UI, light cert shown on download) ─ */}
      <div
        className="relative w-full max-w-3xl rounded-xl overflow-hidden shadow-2xl"
        style={{
          background: "#fffef8",
          border: "3px solid #1a1a2e",
          aspectRatio: "1080/780",
        }}
      >
        {/* Gold inner border */}
        <div
          className="absolute inset-2 rounded-lg pointer-events-none"
          style={{ border: "1px solid #c9a84c60" }}
        />

        {/* Corner dots */}
        {(["top-4 left-4","top-4 right-4","bottom-4 left-4","bottom-4 right-4"] as const).map((p,i) => (
          <div key={i} className={`absolute ${p} w-2.5 h-2.5 rounded-full`} style={{ background: "#c9a84c" }} />
        ))}

        <div className="flex flex-col items-center justify-center h-full gap-1.5 px-10 text-center py-6">
          {/* Logo — exact navbar replica */}
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-7 h-7 rounded-sm border border-[#3f3f46] flex items-center justify-center bg-[#18181b]">
              {/* Lucide Keyboard icon — exact paths from lucide.dev/icons/keyboard */}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <circle cx="8"  cy="8"  r="0.5" fill="white" stroke="none"/>
                <circle cx="12" cy="8"  r="0.5" fill="white" stroke="none"/>
                <circle cx="16" cy="8"  r="0.5" fill="white" stroke="none"/>
                <circle cx="8"  cy="12" r="0.5" fill="white" stroke="none"/>
                <circle cx="12" cy="12" r="0.5" fill="white" stroke="none"/>
                <circle cx="16" cy="12" r="0.5" fill="white" stroke="none"/>
                <line x1="8" y1="16" x2="16" y2="16"/>
              </svg>
            </div>
            <span className="font-display text-lg tracking-tight text-[#18181b]">
              KairoKey
            </span>
          </div>

          {/* Title */}
          <p className="font-serif font-bold text-sm tracking-widest text-[#1a1a2e]">
            CERTIFICATE OF ACHIEVEMENT
          </p>
          <div className="w-40 h-px bg-[#c9a84c] opacity-60 my-0.5" />
          <p className="font-mono text-[10px] tracking-widest" style={{ color: previewColor + "cc" }}>
            — {tier.toUpperCase()} —
          </p>

          <p className="text-[#6b7280] text-xs italic mt-1">This is to certify that</p>
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#111827]">{name}</h2>

          <p className="text-[#6b7280] text-xs italic">maintains an average typing speed of</p>

          {/* WPM */}
          <div className="flex items-end gap-1.5">
            <span className="font-mono font-bold leading-none" style={{ fontSize: "clamp(3rem, 9vw, 5rem)", color: previewColor }}>
              {wpm}
            </span>
            <span className="font-mono font-bold text-base text-[#6b7280] mb-1.5">WPM</span>
          </div>

          <p className="text-[10px] text-[#6b7280] font-mono">
            {accuracy}% avg accuracy · {totalSessions} sessions
          </p>

          <p className="text-[10px] text-[#9ca3af] italic max-w-lg leading-relaxed mt-1">
            {aiMessage.slice(0, 140)}…
          </p>

          <div className="w-4/5 border-t border-[#e5e7eb] my-2" />

          <div className="flex items-center gap-6 text-[10px] text-[#9ca3af] font-mono">
            <span>🔥 {longestStreak}-day streak</span>
            <span>📋 {totalSessions} sessions</span>
            <span>📅 {today}</span>
          </div>

          <p className="text-[9px] text-[#d1d5db] font-mono mt-1">kairokey.space</p>
        </div>
      </div>

      {/* ── Buttons ─────────────────────────────────────────────── */}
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
