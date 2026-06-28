"use client";

import React, { useState } from "react";
import { Download, Share2, Check, Flame, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CertificateCardProps {
  name:          string;
  wpm:           number;
  accuracy:      number;
  totalSessions: number;
  longestStreak: number;
  certId:        string;
  /** Date string from the SERVER — e.g. "June 28, 2026" — never trust client clock */
  issueDate:     string;
}

// ── KairoKey light-mode design tokens ──────────────────────────
const T = {
  bg:     "#faf9f6",   // warm off-white background
  card:   "#ffffff",   // card surface
  fg:     "#1a1714",   // dark charcoal text
  muted:  "#6b6560",   // muted text
  subtle: "#9a948e",   // dimmer muted
  dimmed: "#b0aba5",   // stats / very dim
  border: "#1a1714",   // outer border (dark)
  gold:   "#c9a84c",   // inner accent / corners
};

// ── Tier ────────────────────────────────────────────────────────
function getTier(wpm: number): { tier: string; accent: string } {
  if (wpm >= 120) return { tier: "Grand Master",  accent: "#7c3aed" };
  if (wpm >= 100) return { tier: "Master",         accent: "#b45309" };
  if (wpm >= 80)  return { tier: "Advanced",       accent: "#047857" };
  if (wpm >= 60)  return { tier: "Proficient",     accent: "#1d4ed8" };
  if (wpm >= 40)  return { tier: "Intermediate",   accent: "#4b5563" };
  return            { tier: "Beginner",            accent: "#6b7280" };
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

// Draws the double border + corner ornaments exactly as seen in preview
function drawFrame(ctx: CanvasRenderingContext2D, W: number, H: number) {
  // Outer dark border
  ctx.strokeStyle = T.border;
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Inner gold border
  ctx.strokeStyle = T.gold;
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // Corner ornaments — gold dot + extending lines
  const corners = [
    [32, 32], [W - 32, 32], [32, H - 32], [W - 32, H - 32],
  ] as [number, number][];

  corners.forEach(([cx, cy]) => {
    // Dot
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = T.gold;
    ctx.fill();

    // Horizontal lines
    const dx = cx < W / 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(cx + dx * 8,  cy);
    ctx.lineTo(cx + dx * 18, cy);
    ctx.strokeStyle = T.gold;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Vertical lines
    const dy = cy < H / 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 8);
    ctx.lineTo(cx, cy + dy * 18);
    ctx.stroke();
  });
}

// Exact Lucide Keyboard icon in a dark box (same as navbar)
function drawNavLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const boxSize = 44, br = 6;

  // Dark box (bg-primary in light mode = T.fg = dark charcoal)
  rrect(ctx, cx - boxSize / 2, cy - boxSize / 2, boxSize, boxSize, br);
  ctx.fillStyle = T.fg;
  ctx.fill();

  // Lucide Keyboard SVG paths scaled to fit
  const scale = 20 / 24;
  const ox = cx - 10, oy = cy - 10;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = T.bg;   // light icon on dark box
  ctx.fillStyle   = T.bg;
  ctx.lineWidth   = 2 / scale;
  ctx.lineCap     = "round";
  ctx.lineJoin    = "round";

  // Keyboard body outline
  ctx.beginPath();
  ctx.roundRect(2, 4, 20, 16, 2);
  ctx.stroke();

  // Key dots
  [[8,8],[12,8],[16,8],[8,12],[12,12],[16,12]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 0.7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Spacebar
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.lineTo(16, 16);
  ctx.stroke();

  ctx.restore();
}

async function drawStamp(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, accent: string
) {
  const SIZE = 90; // smaller, cleaner

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload  = () => resolve(i);
      i.onerror = reject;
      i.src = "/stamp.png";
    });

    // ── Remove background via pixel stripping ───────────────────────
    // Draw original to an offscreen canvas so we can manipulate pixels
    const off = document.createElement("canvas");
    off.width = off.height = 400; // stamp image is 400x400
    const offCtx = off.getContext("2d")!;
    offCtx.drawImage(img, 0, 0, 400, 400);

    const imgData = offCtx.getImageData(0, 0, 400, 400);
    const px = imgData.data;
    for (let i = 0; i < px.length; i += 4) {
      const brightness = (px[i] + px[i + 1] + px[i + 2]) / 3;
      // Strip white/very light pixels (background)
      if (brightness > 210) {
        px[i + 3] = 0; // fully transparent
      } else if (brightness > 160) {
        // Partially transparent for anti-alias edge pixels
        px[i + 3] = Math.round(((210 - brightness) / 50) * px[i + 3]);
      }
    }
    offCtx.putImageData(imgData, 0, 0);
    // ────────────────────────────────────────────────────

    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.drawImage(off, cx - SIZE / 2, cy - SIZE / 2, SIZE, SIZE);
    ctx.restore();
  } catch {
    // Fallback: clean drawn stamp
    const r = 44;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = accent + "70";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 9px monospace";
    ctx.fillStyle = accent;
    ctx.fillText("KAIROKEY", cx, cy - 7);
    ctx.fillText("CERTIFIED", cx, cy + 7);
    ctx.textBaseline = "alphabetic";
    ctx.restore();
  }
}

function drawSignature(ctx: CanvasRenderingContext2D, x: number, baseY: number) {
  ctx.font = "italic 18px 'Instrument Serif', Georgia, serif";
  ctx.fillStyle = T.muted;
  ctx.textAlign = "left";
  ctx.fillText("Mohit (MohitXCode)", x, baseY);

  ctx.beginPath();
  ctx.moveTo(x, baseY + 6);
  ctx.lineTo(x + 160, baseY + 6);
  ctx.strokeStyle = "#d8d4ce";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = "10px 'JetBrains Mono', monospace";
  ctx.fillStyle = T.subtle;
  ctx.fillText("Founder, KairoKey", x, baseY + 22);
}

// ── Main component ───────────────────────────────────────────────
export function CertificateCard({
  name, wpm, accuracy, totalSessions, longestStreak, certId, issueDate,
}: CertificateCardProps) {
  const [copied, setCopied]           = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { tier, accent }  = getTier(wpm);
  // Use server-provided issueDate — never the client device clock
  const today = issueDate;
  const aiMessage = getMessage(wpm, accuracy, totalSessions);

  // ── Canvas download (2× retina) ─────────────────────────────────
  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      // Wait for all fonts to be ready so canvas uses exact same fonts as preview
      await document.fonts.ready;

      const W = 1080, H = 760;
      const canvas = document.createElement("canvas");
      canvas.width  = W * 2;
      canvas.height = H * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(2, 2);

      // Background
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, W, H);

      // Frame (double border + corner ornaments)
      drawFrame(ctx, W, H);

      // ── Logo — centered group (icon box + "KairoKey") ────────────
      ctx.font = "bold 20px 'Instrument Serif', Georgia, serif";
      const txtW   = ctx.measureText("KairoKey").width;
      const boxSz  = 44;
      const logoGap = 14;
      const grpW   = boxSz + logoGap + txtW;
      const logoX  = W / 2 - grpW / 2;
      const logoY  = 68;

      drawNavLogo(ctx, logoX + boxSz / 2, logoY);

      ctx.font = "bold 20px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.fg;
      ctx.textAlign = "left";
      ctx.fillText("KairoKey", logoX + boxSz + logoGap, logoY + 7);
      ctx.textAlign = "center";

      // ── Thin separator ──────────────────────────────────────────
      ctx.beginPath();
      ctx.moveTo(60, 104);
      ctx.lineTo(W - 60, 104);
      ctx.strokeStyle = "#d8d4ce";
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── CERTIFICATE OF ACHIEVEMENT ──────────────────────────────
      ctx.font = "bold 26px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.fg;
      ctx.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 140);

      // ── Tier ────────────────────────────────────────────────────
      ctx.font = "11px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.muted;
      ctx.fillText(`— ${tier.toUpperCase()} —`, W / 2, 162);

      // ── "This is to certify that" ─────────────────────────────
      ctx.font = "italic 15px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.subtle;
      ctx.fillText("This is to certify that", W / 2, 198);

      // ── Name ───────────────────────────────────────────────────
      ctx.font = "bold 56px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.fg;
      ctx.fillText(name, W / 2, 275);

      // Underline under name
      const nameW = ctx.measureText(name).width;
      const uLen  = Math.min(nameW, 340);
      ctx.beginPath();
      ctx.moveTo(W / 2 - uLen / 2, 285);
      ctx.lineTo(W / 2 + uLen / 2, 285);
      ctx.strokeStyle = accent + "60";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // ── "maintains an average typing speed of" ─────────────────
      ctx.font = "italic 15px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.subtle;
      ctx.fillText("maintains an average typing speed of", W / 2, 316);

      // ── WPM group (number + label, no overlap) ─────────────────
      ctx.font = "bold 88px 'JetBrains Mono', monospace";
      const wpmStr = `${wpm}`;
      const numW   = ctx.measureText(wpmStr).width;
      ctx.font = "bold 26px 'JetBrains Mono', monospace";
      const lblW   = ctx.measureText(" WPM").width;
      const wpmGrpX = W / 2 - (numW + lblW) / 2;

      ctx.font = "bold 88px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.fg;
      ctx.textAlign = "left";
      ctx.fillText(wpmStr, wpmGrpX, 402);

      ctx.font = "bold 26px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.muted;
      ctx.fillText(" WPM", wpmGrpX + numW, 386);
      ctx.textAlign = "center";

      // ── Accuracy + sessions ────────────────────────────────────
      ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.subtle;
      ctx.fillText(
        `${accuracy}% average accuracy  ·  ${totalSessions} sessions completed`,
        W / 2, 432
      );

      // ── AI message ─────────────────────────────────────────────
      ctx.font = "italic 13px 'Instrument Serif', Georgia, serif";
      ctx.fillStyle = T.subtle;
      wrapText(ctx, aiMessage, W / 2, 462, 840, 22);

      // ── Divider ────────────────────────────────────────────────
      ctx.beginPath();
      ctx.moveTo(60, 524);
      ctx.lineTo(W - 60, 524);
      ctx.strokeStyle = "#d8d4ce";
      ctx.lineWidth = 1;
      ctx.stroke();

      // ── Stats row — Lucide icons via Path2D (matches preview exactly) ──
      {
        const ICON = 10;      // rendered icon size (px)
        const GAP  = 4;       // icon → text gap
        const streakTxt = `${longestStreak}-day streak`;
        const sessTxt   = `${totalSessions} sessions`;
        const dot       = "  ·  ";

        ctx.font = "11px 'JetBrains Mono', monospace";
        const sw = ctx.measureText(streakTxt).width;
        const dw = ctx.measureText(dot).width;
        const tw = ctx.measureText(sessTxt).width;
        const groupW = (ICON + GAP) * 2 + sw + dw + tw;

        let rx = W / 2 - groupW / 2;
        const ry = 554;

        // ── Flame icon (orange) ──────────────────────────────────
        ctx.save();
        const fScl = ICON / 24;
        ctx.translate(rx, ry - ICON * 0.82);
        ctx.scale(fScl, fScl);
        ctx.fillStyle = "#f97316";
        ctx.fill(new Path2D(
          "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 " +
          ".5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3" +
          "a2.5 2.5 0 0 0 2.5 3z"
        ));
        ctx.restore();
        rx += ICON + GAP;

        // ── Streak text ─────────────────────────────────────────
        ctx.textAlign = "left";
        ctx.fillStyle = T.dimmed;
        ctx.fillText(streakTxt, rx, ry);
        rx += sw;

        // ── Dot separator ───────────────────────────────────────
        ctx.fillText(dot, rx, ry);
        rx += dw;

        // ── BookOpen icon (charcoal) ─────────────────────────────
        ctx.save();
        const bScl = ICON / 24;
        ctx.translate(rx, ry - ICON * 0.82);
        ctx.scale(bScl, bScl);
        ctx.strokeStyle = T.dimmed;
        ctx.lineWidth   = 2;
        ctx.lineCap     = "round";
        ctx.lineJoin    = "round";
        ctx.stroke(new Path2D("M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"));
        ctx.stroke(new Path2D("M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"));
        ctx.restore();
        rx += ICON + GAP;

        // ── Sessions text ───────────────────────────────────────
        ctx.textAlign = "left";
        ctx.fillStyle = T.dimmed;
        ctx.fillText(sessTxt, rx, ry);
        ctx.textAlign = "center";
      }


      // ── Signature (left) + Date of Issue (right) ───────────────────
      drawSignature(ctx, 72, 620);

      // "ISSUED ON" label + date — right-aligned, opposite the signature
      ctx.textAlign = "right";
      ctx.font = "9px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.subtle;
      ctx.fillText("ISSUED ON", W - 72, 608);
      ctx.font = "bold 12px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.muted;
      ctx.fillText(today, W - 72, 626);
      ctx.textAlign = "center";


      // ── Footer ────────────────────────────────────────────────────
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.fillStyle = T.dimmed;
      ctx.textAlign = "center";
      // Cert ID — verification number
      ctx.fillText(`Cert ID: ${certId}  ·  Verify at kairokey.space/verify`, W / 2, H - 38);
      // Site
      ctx.fillStyle = T.dimmed;
      ctx.fillText("kairokey.space", W / 2, H - 24);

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
      {/*
        Preview card — exactly matches the downloaded PNG:
        - Warm off-white background
        - Double border (dark outer + gold inner)
        - Gold corner ornaments
        - Same fonts, same layout
      */}
      <div
        className="relative w-full max-w-4xl overflow-hidden"
        style={{
          background: T.bg,
          border: `3px solid ${T.border}`,
          aspectRatio: "1080/760",
        }}
      >
        {/* Inner gold border */}
        <div
          className="absolute pointer-events-none"
          style={{
            inset: "7px",
            border: `1px solid ${T.gold}`,
          }}
        />

        {/* Corner ornaments — top-left */}
        {([
          { top: "15px", left: "15px",  tr: "right", tb: "bottom" },
          { top: "15px", right: "15px", tr: "left",  tb: "bottom" },
          { bottom: "15px", left: "15px",  tr: "right", tb: "top"  },
          { bottom: "15px", right: "15px", tr: "left",  tb: "top"  },
        ] as const).map((pos, i) => (
          <div key={i} className="absolute" style={{ ...pos }}>
            <div className="relative w-4 h-4">
              <div className="absolute w-2 h-2 rounded-full" style={{
                background: T.gold,
                top: "50%", left: "50%",
                transform: "translate(-50%,-50%)",
              }} />
              {/* Horizontal arm */}
              <div className="absolute h-px" style={{
                background: T.gold,
                width: "10px",
                top: "50%",
                [pos.tr === "right" ? "left" : "right"]: "100%",
                transform: "translateY(-50%)",
              }} />
              {/* Vertical arm */}
              <div className="absolute w-px" style={{
                background: T.gold,
                height: "10px",
                left: "50%",
                [pos.tb === "bottom" ? "top" : "bottom"]: "100%",
                transform: "translateX(-50%)",
              }} />
            </div>
          </div>
        ))}

        <div className="flex flex-col items-center justify-center h-full gap-2 px-10 text-center py-4">
          {/* Logo — dark box + keyboard icon + KairoKey */}
          <div className="flex items-center gap-3.5 mb-1">
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0"
              style={{ background: T.fg }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke={T.bg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <circle cx="8"  cy="8"  r="0.6" fill={T.bg} stroke="none"/>
                <circle cx="12" cy="8"  r="0.6" fill={T.bg} stroke="none"/>
                <circle cx="16" cy="8"  r="0.6" fill={T.bg} stroke="none"/>
                <circle cx="8"  cy="12" r="0.6" fill={T.bg} stroke="none"/>
                <circle cx="12" cy="12" r="0.6" fill={T.bg} stroke="none"/>
                <circle cx="16" cy="12" r="0.6" fill={T.bg} stroke="none"/>
                <line x1="8" y1="16" x2="16" y2="16"/>
              </svg>
            </div>
            <span className="font-display text-xl tracking-tight font-bold" style={{ color: T.fg }}>
              KairoKey
            </span>
          </div>

          {/* Thin rule */}
          <div className="w-full h-px" style={{ background: "#d8d4ce" }} />

          {/* Title */}
          <p className="font-display font-bold text-sm tracking-widest mt-1" style={{ color: T.fg }}>
            CERTIFICATE OF ACHIEVEMENT
          </p>
          <p className="font-mono text-[10px] tracking-widest" style={{ color: T.muted }}>
            — {tier.toUpperCase()} —
          </p>

          <p className="font-display italic text-xs mt-1" style={{ color: T.subtle }}>
            This is to certify that
          </p>

          <h2 className="font-display text-4xl md:text-5xl font-bold" style={{ color: T.fg }}>
            {name}
          </h2>

          <p className="font-display italic text-xs" style={{ color: T.subtle }}>
            maintains an average typing speed of
          </p>

          {/* WPM */}
          <div className="flex items-end gap-1.5">
            <span className="font-mono font-bold leading-none" style={{
              fontSize: "clamp(2.8rem, 9vw, 5rem)", color: T.fg,
            }}>
              {wpm}
            </span>
            <span className="font-mono font-bold text-lg mb-1.5" style={{ color: T.muted }}>
              WPM
            </span>
          </div>

          <p className="font-mono text-[10px]" style={{ color: T.subtle }}>
            {accuracy}% average accuracy · {totalSessions} sessions completed
          </p>

          <p className="font-display italic text-[10px] max-w-xl leading-relaxed" style={{ color: T.subtle }}>
            {aiMessage.slice(0, 160)}…
          </p>

          {/* Divider */}
          <div className="w-full h-px" style={{ background: "#d8d4ce" }} />

          {/* Stats — Lucide icons matching site design DNA */}
          <div className="flex items-center gap-4 font-mono text-[10px]" style={{ color: T.dimmed }}>
            <span className="flex items-center gap-1">
              <Flame size={9} style={{ color: "#f97316" }} />
              {longestStreak}-day streak
            </span>
            <span style={{ color: "#d8d4ce" }}>·</span>
            <span className="flex items-center gap-1">
              <BookOpen size={9} />
              {totalSessions} sessions
            </span>
          </div>

          {/* Bottom row: cert ID (left) + Date of Issue (right) — mirrors canvas */}
          <div className="w-full flex items-end justify-between gap-4">
            <div className="flex flex-col gap-0.5 text-left">
              <p className="font-mono text-[9px]" style={{ color: T.dimmed }}>kairokey.space</p>
              <p className="font-mono text-[8px] tracking-wider" style={{ color: T.dimmed }}>{certId}</p>
            </div>
            <div className="flex flex-col items-end gap-0.5 text-right">
              <p className="font-mono text-[8px] uppercase tracking-widest" style={{ color: T.subtle }}>Issued on</p>
              <p className="font-mono font-bold text-[10px]" style={{ color: T.muted }}>{today}</p>
            </div>
          </div>


        </div>
      </div>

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
