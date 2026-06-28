"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ── Sound presets ─────────────────────────────────────────────
export type SoundPreset = "silent" | "soft" | "clicky" | "typewriter";

const PRESET_LABELS: Record<SoundPreset, string> = {
  silent:     "Silent",
  soft:       "Soft",
  clicky:     "Clicky",
  typewriter: "Typewriter",
};

const PRESET_ORDER: SoundPreset[] = ["silent", "soft", "clicky", "typewriter"];

const LS_KEY = "kk-sound-preset";

// ── Web Audio synth per preset ────────────────────────────────

function playSoft(ctx: AudioContext) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = "sine";
  osc.frequency.setValueAtTime(900, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.04);

  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.05);
}

function playClicky(ctx: AudioContext) {
  // High-freq tick + brief noise burst
  const bufferSize = ctx.sampleRate * 0.02; // 20ms
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.12));
  }

  const noise = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  noise.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 4000;
  filter.Q.value = 0.8;

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  gain.gain.setValueAtTime(0.35, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.02);

  noise.start(ctx.currentTime);
  noise.stop(ctx.currentTime + 0.025);

  // Add a quick thump for mechanical feel
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);

  osc.type = "square";
  osc.frequency.setValueAtTime(1200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.012);

  oscGain.gain.setValueAtTime(0.12, ctx.currentTime);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.014);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.015);
}

function playTypewriter(ctx: AudioContext) {
  // Low thump (carriage weight) + metallic clack
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(180, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.035);

  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);

  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.045);

  // Metallic high clack
  const bufSize = Math.floor(ctx.sampleRate * 0.015);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.2));
  }

  const noise = ctx.createBufferSource();
  const hiFilter = ctx.createBiquadFilter();
  const noiseGain = ctx.createGain();

  noise.buffer = buf;
  hiFilter.type = "highpass";
  hiFilter.frequency.value = 2500;

  noise.connect(hiFilter);
  hiFilter.connect(noiseGain);
  noiseGain.connect(ctx.destination);

  noiseGain.gain.setValueAtTime(0.18, ctx.currentTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.018);

  noise.start(ctx.currentTime);
  noise.stop(ctx.currentTime + 0.02);
}

// ── Hook ──────────────────────────────────────────────────────

export function useTypingSounds() {
  const [preset, setPreset] = useState<SoundPreset>("clicky");
  const ctxRef = useRef<AudioContext | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_KEY) as SoundPreset | null;
      if (saved && PRESET_ORDER.includes(saved)) setPreset(saved);
    } catch { /* ignore */ }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try { localStorage.setItem(LS_KEY, preset); } catch { /* ignore */ }
  }, [preset]);

  // Lazily create AudioContext (requires user gesture first)
  const getCtx = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!ctxRef.current) {
      try {
        ctxRef.current = new AudioContext();
      } catch { return null; }
    }
    // Resume if suspended (browser autoplay policy)
    if (ctxRef.current.state === "suspended") {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const playSound = useCallback((isError = false) => {
    if (preset === "silent") return;
    const ctx = getCtx();
    if (!ctx) return;

    try {
      if (isError) {
        // Error sound: low-pitched short buzz
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.connect(g);
        g.connect(ctx.destination);
        osc.type = "square";
        osc.frequency.setValueAtTime(120, ctx.currentTime);
        g.gain.setValueAtTime(0.08, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.065);
        return;
      }

      switch (preset) {
        case "soft":       playSoft(ctx);       break;
        case "clicky":     playClicky(ctx);     break;
        case "typewriter": playTypewriter(ctx); break;
      }
    } catch { /* non-fatal */ }
  }, [preset, getCtx]);

  const cyclePreset = useCallback(() => {
    setPreset((p) => {
      const idx = PRESET_ORDER.indexOf(p);
      return PRESET_ORDER[(idx + 1) % PRESET_ORDER.length];
    });
  }, []);

  return { preset, setPreset, cyclePreset, playSound, presetLabels: PRESET_LABELS, presetOrder: PRESET_ORDER };
}
