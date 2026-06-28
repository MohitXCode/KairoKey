"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Heart, RefreshCw, Shield, ChevronLeft, Bomb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── Word banks by difficulty ────────────────────────────────────
const W_EASY   = ["cat","dog","run","fly","big","hop","lit","fun","cup","top","red","hot","sun","box","key","log","cap","fox","jam","mop","pan","tip","van","arm","ace","bat","bit","cog","dip","elk"];
const W_MEDIUM = ["blast","spark","flame","quick","light","brave","sharp","drive","storm","press","track","blend","reach","train","clock","dance","field","grasp","knife","lodge","might","ocean","pause","quiet","raise","score","teach","vault","water","yield"];
const W_HARD   = ["explode","defense","combine","complex","crucial","declare","dynamic","extreme","forward","generic","harmful","inspect","justice","kitchen","monitor","natural","obvious","pattern","resolve","surface","thunder","uniform","venture","warrior","digital","fragile","gravity","impulse","lattice","cascade"];
const W_EXPERT = ["explosive","detonator","precision","combative","countdown","frequency","magnitude","calculate","decrement","terminate","eliminate","stabilize","accelerate","apparatus","trajectory","dismantle","calibrate","orchestrate","disruptive","fragmentary"];

function wordPool(wave: number): string[] {
  if (wave <= 2) return W_EASY;
  if (wave <= 4) return [...W_EASY, ...W_MEDIUM];
  if (wave <= 7) return [...W_MEDIUM, ...W_HARD];
  return [...W_HARD, ...W_EXPERT];
}

const bombCount = (w: number) => Math.min(2 + Math.floor((w - 1) * 0.8), 6);

// Average word length by wave tier
function avgWordLen(wave: number): number {
  if (wave <= 2) return 3;
  if (wave <= 4) return 5;
  if (wave <= 7) return 7;
  return 9;
}

// Bomb timer = time needed to type ALL bombs in the wave + buffer, gets tighter each wave
function getBombTime(wave: number, nBombs: number): number {
  const CPS    = 3.5; // chars/sec at ~40 WPM comfortable gaming pace
  const avgLen = avgWordLen(wave);
  const typingTime  = (nBombs * avgLen) / CPS; // if player types every bomb word
  const withBuffer  = typingTime * 2.0;         // 2× buffer so it feels achievable
  const waveScale   = Math.max(0.55, 1 - (wave - 1) * 0.035); // ~3.5% tighter per wave
  return Math.max(5, Math.round(withBuffer * waveScale * 10) / 10);
}

function pickWords(wave: number, n: number) {
  return [...wordPool(wave)].sort(() => Math.random() - 0.5).slice(0, n);
}

interface BombItem {
  id: number;
  word: string;
  timeLeft: number;
  maxTime: number;
  state: "active" | "defusing" | "exploding";
}

type GS = "idle" | "playing" | "wave_done" | "dead";

let uid = 0;
const spawn = (wave: number): BombItem[] => {
  const n = bombCount(wave);
  const t = getBombTime(wave, n);
  return pickWords(wave, n).map(word => ({ id: uid++, word, timeLeft: t, maxTime: t, state: "active" as const }));
};

export default function BombSquadGame() {
  const [gs, setGs]           = useState<GS>("idle");
  const [bombs, setBombs]     = useState<BombItem[]>([]);
  const [lives, setLives]     = useState(3);
  const [wave, setWave]       = useState(1);
  const [score, setScore]     = useState(0);
  const [input, setInput]     = useState("");
  const [shaking, setShaking] = useState(false);
  const [waveMsg, setWaveMsg] = useState("");
  const [best, setBest]       = useState(0);

  const inputRef         = useRef<HTMLInputElement>(null);
  const tickRef           = useRef<ReturnType<typeof setInterval> | null>(null);
  const livesRef          = useRef(3);
  const gsRef             = useRef<GS>("idle");
  const waveRef           = useRef(1);
  const scoreRef          = useRef(0);
  const wavePopulatedRef  = useRef(false); // true once bombs spawn for a wave

  useEffect(() => { livesRef.current = lives; }, [lives]);
  useEffect(() => { gsRef.current    = gs;    }, [gs]);
  useEffect(() => { waveRef.current  = wave;  }, [wave]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { setBest(parseInt(localStorage.getItem("kk_bomb_best") ?? "0")); }, []);

  const shake = () => { setShaking(true); setTimeout(() => setShaking(false), 480); };

  const onBoom = useCallback((n: number) => {
    shake();
    const next = livesRef.current - n;
    if (next <= 0) {
      setLives(0); setGs("dead");
      const s = scoreRef.current;
      if (s > parseInt(localStorage.getItem("kk_bomb_best") ?? "0")) {
        localStorage.setItem("kk_bomb_best", String(s));
        setBest(s);
      }
    } else { setLives(next); }
  }, []);

  // Tick timer
  useEffect(() => {
    if (gs !== "playing") { if (tickRef.current) clearInterval(tickRef.current); return; }
    tickRef.current = setInterval(() => {
      setBombs(prev => {
        if (gsRef.current !== "playing") return prev;
        let boomed = 0;
        const next = prev.map(b => {
          if (b.state !== "active") return b;
          const t = parseFloat((b.timeLeft - 0.1).toFixed(1));
          if (t <= 0) { boomed++; return { ...b, timeLeft: 0, state: "exploding" as const }; }
          return { ...b, timeLeft: t };
        });
        if (boomed > 0) setTimeout(() => {
          setBombs(p => p.filter(b => b.state !== "exploding"));
          onBoom(boomed);
        }, 650);
        return next;
      });
    }, 100);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [gs, onBoom]);

  // Wave complete — fires whenever bombs array changes while playing
  useEffect(() => {
    if (gs !== "playing") return;

    // Mark wave as populated once we have bombs
    if (bombs.length > 0) {
      wavePopulatedRef.current = true;
    }

    // Trigger wave_done only after we've seen bombs AND all are fully gone
    if (!wavePopulatedRef.current) return;

    // Include "exploding" in still-alive check — wave only ends when explosions finish too
    const stillGoing = bombs.filter(b => b.state === "active" || b.state === "defusing" || b.state === "exploding");
    if (stillGoing.length === 0) {
      wavePopulatedRef.current = false; // reset for next wave
      setGs("wave_done");
      setWaveMsg(`Wave ${waveRef.current} cleared!`);
      const nextW = waveRef.current + 1;
      setTimeout(() => {
        setWave(nextW);
        setBombs(spawn(nextW));
        setGs("playing");
        setInput("");
        inputRef.current?.focus();
      }, 1900);
    }
  }, [bombs, gs]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, "");
    setInput(val);
    const match = bombs.find(b => b.state === "active" && b.word === val);
    if (match) {
      setInput("");
      const pts = Math.round(match.timeLeft * match.word.length * (1 + waveRef.current * 0.25));
      setScore(s => s + pts); scoreRef.current += pts;
      setBombs(p => p.map(b => b.id === match.id ? { ...b, state: "defusing" as const } : b));
      setTimeout(() => setBombs(p => p.filter(b => b.id !== match.id)), 450);
    }
  };

  const start = () => {
    uid = 0; livesRef.current = 3; waveRef.current = 1; scoreRef.current = 0;
    setLives(3); setWave(1); setScore(0); setInput("");
    setBombs(spawn(1)); setGs("playing");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const matchId = input.length > 0 ? (bombs.find(b => b.state === "active" && b.word.startsWith(input))?.id ?? null) : null;
  const rows: BombItem[][] = [];
  for (let i = 0; i < bombs.length; i += 3) rows.push(bombs.slice(i, i + 3));

  return (
    <main className="min-h-screen bg-background pb-24">
      <div className="container-main pt-6">
        <Link href="/games" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition">
          <ChevronLeft size={14} /> All Games
        </Link>
      </div>

      <div className={cn("container-main max-w-2xl py-6", shaking && "animate-[shake_0.48s_ease-in-out]")}>
        {/* Header */}
        <div className="text-center mb-6">
          <p className="eyebrow mb-1">Bomb Squad</p>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Defuse the Bombs</h1>
          <p className="text-muted-foreground text-sm">Type the word on each bomb before it explodes. Stay calm. Move fast.</p>
        </div>

        {/* HUD */}
        {gs !== "idle" && (
          <div className="flex items-center justify-between mb-5 px-1">
            <div className="flex gap-1.5">
              {[0,1,2].map(i => (
                <Heart key={i} size={18} className={i < lives ? "text-red-400 fill-red-400" : "text-muted-foreground/20"} />
              ))}
            </div>
            <span className="font-mono text-sm text-muted-foreground">
              Wave <span className="text-foreground font-bold">{wave}</span>
            </span>
            <span className="font-mono text-sm text-muted-foreground">
              Score <span className="text-primary font-bold">{score.toLocaleString()}</span>
            </span>
          </div>
        )}

        {/* Arena */}
        <div className="relative rounded-2xl border border-border/60 bg-card/20 min-h-72 flex flex-col items-center justify-center p-8 mb-4 overflow-hidden">

          {/* Idle */}
          {gs === "idle" && (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Bomb size={32} className="text-primary" />
              </div>
              <div>
                <p className="text-xl font-bold mb-1">Ready, Defuser?</p>
                <p className="text-muted-foreground text-sm max-w-xs">
                  Each bomb shows a word. Type it to defuse. Miss the timer — lose a life. Survive as many waves as you can.
                </p>
                {best > 0 && (
                  <p className="text-xs font-mono text-muted-foreground mt-2">
                    Best: <span className="text-primary">{best.toLocaleString()} pts</span>
                  </p>
                )}
              </div>
              <Button onClick={start} size="lg">Start Mission</Button>
              <p className="text-xs font-mono text-muted-foreground -mt-1">
                Tip: <span className="text-purple-400">purple glow</span> = your input matches a bomb
              </p>
            </div>
          )}

          {/* Playing */}
          {gs === "playing" && (
            <div className="flex flex-col gap-8 w-full">
              {rows.map((row, ri) => (
                <div key={ri} className="flex justify-center gap-8 flex-wrap">
                  {row.map(b => {
                    const ratio = b.timeLeft / b.maxTime;
                    const isM   = b.id === matchId;
                    const col   = isM ? "#a78bfa" : ratio > 0.5 ? "#22c55e" : ratio > 0.25 ? "#f59e0b" : "#ef4444";
                    const R = 42, C = 2 * Math.PI * R;
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col items-center gap-1"
                        style={{
                          transition: "transform 0.4s cubic-bezier(.34,1.56,.64,1), opacity 0.35s",
                          transform:  b.state === "defusing"  ? "scale(0)"   : b.state === "exploding" ? "scale(1.8)" : "scale(1)",
                          opacity:    (b.state === "defusing" || b.state === "exploding") ? 0 : 1,
                        }}
                      >
                        <div className="relative w-28 h-28 flex items-center justify-center">
                          <svg className="absolute inset-0 -rotate-90" width="112" height="112" viewBox="0 0 112 112">
                            <circle cx="56" cy="56" r={R} fill="none" stroke="#1f2937" strokeWidth="5" />
                            <circle
                              cx="56" cy="56" r={R} fill="none"
                              stroke={col} strokeWidth={isM ? 6 : 4}
                              strokeDasharray={`${C * ratio} ${C}`} strokeLinecap="round"
                              style={{ transition: "stroke-dasharray 0.1s linear, stroke 0.25s, stroke-width 0.1s" }}
                            />
                          </svg>
                          <div
                            className="w-20 h-20 rounded-full flex flex-col items-center justify-center gap-0.5 select-none"
                            style={{
                              background: b.state === "exploding" ? "#7f1d1d" : "#0d1117",
                              border: `2px solid ${col}`,
                              boxShadow: isM ? `0 0 20px ${col}55` : "none",
                              transition: "border-color 0.25s, box-shadow 0.12s",
                            }}
                          >
                            {b.state === "exploding" ? (
                              <span className="text-2xl">💥</span>
                            ) : (
                              <>
                                <span className="font-mono font-bold text-xs text-center px-1 leading-tight">
                                  <span style={{ color: "#a78bfa" }}>{b.word.slice(0, input.length)}</span>
                                  <span style={{ color: isM ? "#e5e7eb" : "#9ca3af" }}>{b.word.slice(input.length)}</span>
                                </span>
                                <span className="font-mono text-[10px]" style={{ color: col }}>
                                  {b.timeLeft.toFixed(1)}s
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* Wave cleared */}
          {gs === "wave_done" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <Shield size={44} className="text-green-400" />
              <p className="text-2xl font-bold text-green-400">{waveMsg}</p>
              <p className="text-muted-foreground text-sm">Brace for the next wave…</p>
            </div>
          )}

          {/* Dead */}
          {gs === "dead" && (
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="text-5xl">💥</span>
              <div>
                <p className="text-2xl font-bold">Mission Failed</p>
                <p className="text-muted-foreground text-sm mt-0.5">
                  Wave {wave} · <span className="font-mono">{score.toLocaleString()} pts</span>
                </p>
                {score > 0 && score >= best && (
                  <p className="text-xs font-mono text-amber-400 mt-1.5">🏆 New personal best!</p>
                )}
              </div>
              <Button onClick={start} className="gap-2 mt-1"><RefreshCw size={14} /> Try Again</Button>
            </div>
          )}
        </div>

        {/* Input */}
        {(gs === "playing" || gs === "wave_done") && (
          <input
            ref={inputRef}
            value={input}
            onChange={handleInput}
            placeholder="type a bomb word…"
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            className={cn(
              "w-full px-5 py-4 rounded-xl border bg-card font-mono text-xl text-center outline-none",
              "focus:ring-2 focus:ring-primary/50 transition placeholder:text-muted-foreground/30",
              matchId !== null && "ring-2 ring-purple-500/50 border-purple-500/30"
            )}
          />
        )}
      </div>

      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}15%,55%{transform:translateX(-7px)}35%,75%{transform:translateX(7px)}}`}</style>
    </main>
  );
}
