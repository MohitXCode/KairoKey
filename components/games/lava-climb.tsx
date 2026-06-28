"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { RefreshCw, ChevronLeft, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── Word banks ──────────────────────────────────────────────────
const W_EASY   = ["cat","dog","run","fly","big","hop","cup","red","hot","sun","box","key","log","cap","fox","jam","mop","pan","tip","van","arm","ace","bat","bit","fog","gut","hug","ivy","jet","keg"];
const W_MEDIUM = ["blast","spark","flame","quick","light","brave","sharp","drive","storm","press","track","blend","reach","train","clock","dance","field","grasp","knife","lodge","might","ocean","pause","quiet","raise","score","teach","vault","water","yield"];
const W_HARD   = ["explode","defense","combine","complex","crucial","declare","dynamic","extreme","forward","generic","harmful","inspect","justice","kitchen","monitor","natural","obvious","pattern","resolve","surface","thunder","uniform","venture","warrior","digital","fragile","gravity","impulse","lattice","cascade"];
const W_EXPERT = ["explosive","detonator","precision","combative","countdown","frequency","magnitude","calculate","decrement","terminate","eliminate","stabilize","accelerate","apparatus","trajectory","dismantle","calibrate","orchestrate","disruptive","fragmentary"];

// ── Difficulty ───────────────────────────────────────────────────
function getLevel(h: number): number { return Math.floor(h / 10) + 1; }

function wordPool(h: number): string[] {
  const lvl = getLevel(h);
  if (lvl === 1) return W_EASY;
  if (lvl === 2) return [...W_EASY, ...W_MEDIUM];
  if (lvl === 3) return W_MEDIUM;
  if (lvl === 4) return [...W_MEDIUM, ...W_HARD];
  if (lvl === 5) return W_HARD;
  return [...W_HARD, ...W_EXPERT];
}

// Lava speed (%/s) — big jumps per level
function lavaSpeed(h: number): number {
  const lvl = getLevel(h);
  return Math.min(3.5 + (lvl - 1) * 2.8, 24);
}

// Climb reward shrinks per level
function climbReward(h: number): number {
  const lvl = getLevel(h);
  return Math.max(6, 21 - (lvl - 1) * 3);
}

const LEVEL_NAMES: Record<number, string> = {
  1:"Warm Up", 2:"Heating Up", 3:"Hot", 4:"Scorching", 5:"Inferno", 6:"Volcanic",
};
function levelName(lvl: number): string { return LEVEL_NAMES[lvl] ?? "APOCALYPSE"; }

function pick(pool: string[], exclude: string): string {
  const c = pool.filter(w => w !== exclude);
  return c[Math.floor(Math.random() * c.length)];
}

type GS = "idle" | "playing" | "dead";

// ── Layout constants ─────────────────────────────────────────────
// Climber is ALWAYS at a fixed Y. Lava visually rises toward it.
const CLIMBER_FIXED_Y = 52;  // % from bottom — always visible
const INITIAL_GAP     = 60;  // gap starts at 60 (arbitrary unit)
const MAX_GAP         = 70;  // cap so reward can't push too high
// Lava fill: 0% when gap=MAX_GAP, CLIMBER_FIXED_Y% when gap=0
function lavaFill(gapPct: number): number {
  const ratio = Math.max(0, Math.min(1, 1 - gapPct / MAX_GAP));
  return ratio * CLIMBER_FIXED_Y;
}

const LVL_COLORS: Record<number, string> = {
  1:"#22c55e", 2:"#84cc16", 3:"#eab308", 4:"#f97316", 5:"#ef4444", 6:"#dc2626",
};

export default function LavaClimbGame() {
  const [gs, setGs]               = useState<GS>("idle");
  const [height, setHeight]       = useState(0);
  const [level, setLevel]         = useState(1);
  const [gap, setGap]             = useState(INITIAL_GAP);
  const [word, setWord]           = useState("");
  const [input, setInput]         = useState("");
  const [best, setBest]           = useState(0);
  const [shaking, setShaking]     = useState(false);
  const [jumped, setJumped]       = useState(false); // brief climb animation
  const [lvlUpMsg, setLvlUpMsg]   = useState("");
  const [showLvlUp, setShowLvlUp] = useState(false);

  const gsRef     = useRef<GS>("idle");
  const heightRef = useRef(0);
  const levelRef  = useRef(1);
  const gapRef    = useRef(INITIAL_GAP);
  const wordRef   = useRef("");
  const lastTsRef = useRef(0);
  const rafRef    = useRef<number>();
  const inputRef  = useRef<HTMLInputElement>(null);

  useEffect(() => { setBest(parseInt(localStorage.getItem("kk_lava_best") ?? "0")); }, []);
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const shake = () => { setShaking(true); setTimeout(() => setShaking(false), 400); };

  const gameLoop = useCallback((ts: number) => {
    if (gsRef.current !== "playing") return;
    const delta = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0.016;
    lastTsRef.current = ts;

    const speed  = lavaSpeed(heightRef.current);
    const newGap = gapRef.current - speed * delta;
    gapRef.current = newGap;
    setGap(newGap);

    if (newGap <= 0) {
      shake();
      gsRef.current = "dead";
      setGs("dead");
      const h = heightRef.current;
      const prev = parseInt(localStorage.getItem("kk_lava_best") ?? "0");
      if (h > prev) { localStorage.setItem("kk_lava_best", String(h)); setBest(h); }
      return;
    }
    rafRef.current = requestAnimationFrame(gameLoop);
  }, []);

  const startGame = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    heightRef.current = 0; gapRef.current = INITIAL_GAP;
    lastTsRef.current = 0; levelRef.current = 1;
    gsRef.current = "playing";
    const w = pick(wordPool(0), "");
    wordRef.current = w;
    setHeight(0); setLevel(1); setGap(INITIAL_GAP); setWord(w); setInput(""); setGs("playing");
    rafRef.current = requestAnimationFrame(gameLoop);
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, "");
    setInput(val);
    if (val !== wordRef.current) return;

    setInput("");
    const newH = heightRef.current + 1;
    heightRef.current = newH;
    setHeight(newH);

    // Level-up
    const newLevel = getLevel(newH);
    if (newLevel > levelRef.current) {
      levelRef.current = newLevel;
      setLevel(newLevel);
      setLvlUpMsg(`Level ${newLevel} — ${levelName(newLevel)}!`);
      setShowLvlUp(true);
      setTimeout(() => setShowLvlUp(false), 1600);
    }

    // Restore gap (capped at MAX_GAP)
    const reward = climbReward(newH);
    const newGap = Math.min(MAX_GAP, gapRef.current + reward);
    gapRef.current = newGap;
    setGap(newGap);

    // Next word
    const next = pick(wordPool(newH), wordRef.current);
    wordRef.current = next;
    setWord(next);

    // Climb jump flash
    setJumped(true);
    setTimeout(() => setJumped(false), 220);
  };

  // Visual values — all derived from gap, capped so nothing leaves arena
  const gapClamped  = Math.max(0, Math.min(MAX_GAP, gap));
  const danger      = gapClamped < 22;
  const lavaPct     = lavaFill(gapClamped);   // % of arena from bottom filled by lava
  const speed       = lavaSpeed(height).toFixed(1);
  const safetyPct   = (gapClamped / MAX_GAP) * 100; // 0-100 for the bar
  const lvlColor    = LVL_COLORS[level] ?? "#dc2626";

  // Climber always at CLIMBER_FIXED_Y %, slight jump to CLIMBER_FIXED_Y + 6 on climb
  const climberY = jumped ? CLIMBER_FIXED_Y + 7 : CLIMBER_FIXED_Y;

  return (
    <main className="min-h-screen bg-background pb-24">
      <div className="container-main pt-6">
        <Link href="/games" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition">
          <ChevronLeft size={14} /> All Games
        </Link>
      </div>

      <div className={cn("container-main max-w-xl py-6", shaking && "animate-[shake_0.4s_ease-in-out]")}>
        {/* Header */}
        <div className="text-center mb-6">
          <p className="eyebrow mb-1">Lava Climb</p>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Keep Climbing</h1>
          <p className="text-muted-foreground text-sm">
            Type each word to climb a rung. Every 10 rungs — a new level, faster lava.
          </p>
        </div>

        {/* Stats */}
        <div className="flex justify-between items-center mb-4 font-mono text-sm px-1">
          <span className="text-muted-foreground">
            Height <span className="text-primary font-bold tabular-nums">{height}</span>
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold border"
            style={{ color: lvlColor, borderColor: `${lvlColor}50`, background: `${lvlColor}15` }}>
            Lv.{level} {levelName(level)}
          </span>
          <span className="text-muted-foreground">
            Lava <span className={cn("font-bold tabular-nums", danger ? "text-red-400 animate-pulse" : "text-orange-400")}>{speed}</span>/s
          </span>
        </div>

        {/* Arena */}
        <div className="relative rounded-2xl border border-border/40 overflow-hidden mb-5 select-none"
          style={{ height: "420px" }}>

          {/* Sky */}
          <div className="absolute inset-0"
            style={{ background: "linear-gradient(to bottom, #060c1f 0%, #0f1f3d 60%, #1a2a18 100%)" }} />

          {/* Stars */}
          <div className="absolute inset-0 opacity-35" style={{
            backgroundImage: [
              "radial-gradient(1px 1px at 12% 15%, #fff, transparent)",
              "radial-gradient(1px 1px at 30% 8%, #fff, transparent)",
              "radial-gradient(1px 1px at 52% 22%, #fff, transparent)",
              "radial-gradient(1px 1px at 72% 6%, #fff, transparent)",
              "radial-gradient(1px 1px at 88% 16%, #fff, transparent)",
              "radial-gradient(1px 1px at 20% 40%, #fff, transparent)",
              "radial-gradient(1px 1px at 64% 38%, #fff, transparent)",
            ].join(", "),
          }} />

          {/* Ladder — above lava surface */}
          {gs === "playing" && (
            <>
              <div className="absolute bg-amber-900/30 w-0.5"
                style={{ left: "calc(50% - 28px)", bottom: `${lavaPct}%`, top: 0 }} />
              <div className="absolute bg-amber-900/30 w-0.5"
                style={{ left: "calc(50% + 28px)", bottom: `${lavaPct}%`, top: 0 }} />
              {Array.from({ length: 8 }).map((_, i) => {
                const rungY = lavaPct + (i + 1) * 7; // rungs above lava
                if (rungY > 95) return null;
                return (
                  <div key={i} className="absolute bg-amber-900/25 h-px"
                    style={{ left: "calc(50% - 28px)", right: "calc(50% - 28px)", bottom: `${rungY}%` }} />
                );
              })}
            </>
          )}

          {/* Lava body */}
          <div className="absolute inset-x-0 bottom-0" style={{
            height: `${lavaPct}%`,
            background: "linear-gradient(to top, #7f1d1d 0%, #dc2626 35%, #f97316 72%, #fbbf24 100%)",
          }} />

          {/* Lava glow surface */}
          {gs === "playing" && (
            <div className="absolute inset-x-0 pointer-events-none" style={{
              bottom: `${lavaPct - 0.5}%`, height: "18px",
              background: "linear-gradient(to right, #f97316bb, #fbbf24dd, #f97316bb)",
              filter: "blur(3px)",
            }} />
          )}

          {/* Danger vignette */}
          {danger && (
            <div className="absolute inset-0 pointer-events-none" style={{
              background: "radial-gradient(ellipse at bottom, #ef444430 0%, transparent 65%)",
            }} />
          )}

          {/* Safety bar */}
          {gs === "playing" && (
            <div className="absolute right-3 top-3 bottom-3 w-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="absolute bottom-0 left-0 right-0 rounded-full" style={{
                height: `${safetyPct}%`,
                background: danger
                  ? "linear-gradient(to top, #ef4444, #f97316)"
                  : "linear-gradient(to top, #22c55e, #86efac)",
                transition: "height 0.06s linear",
              }} />
            </div>
          )}

          {/* Climber — fixed position, slight jump on word */}
          {gs === "playing" && (
            <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none" style={{
              bottom: `${climberY}%`,
              transition: "bottom 0.18s cubic-bezier(.34,1.56,.64,1)",
            }}>
              <span className="text-3xl leading-none" style={{
                filter: jumped ? "brightness(2) drop-shadow(0 0 10px #4ade80)" : "none",
                transition: "filter 0.2s",
              }}>🧗</span>
            </div>
          )}

          {/* Word label — always near climber, fixed Y */}
          {gs === "playing" && (
            <div className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap pointer-events-none"
              style={{ bottom: `${CLIMBER_FIXED_Y + 10}%` }}>
              <div className={cn(
                "px-4 py-1.5 rounded-lg font-mono font-bold text-xl border",
                danger
                  ? "bg-red-900/80 border-red-500/60 text-red-200"
                  : "bg-black/75 border-white/15 text-white"
              )}>
                {input.length > 0 && word.startsWith(input) ? (
                  <><span className="text-purple-400">{word.slice(0, input.length)}</span>
                    <span>{word.slice(input.length)}</span></>
                ) : word}
              </div>
            </div>
          )}

          {/* Level-up toast */}
          {showLvlUp && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg font-mono text-sm font-bold border whitespace-nowrap animate-[fadeInDrop_0.35s_ease]"
              style={{ background: `${lvlColor}20`, borderColor: `${lvlColor}50`, color: lvlColor }}>
              🔥 {lvlUpMsg}
            </div>
          )}

          {/* Idle */}
          {gs === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
              <div className="text-center">
                <p className="text-4xl mb-3">🧗</p>
                <p className="text-xl font-bold text-white mb-1">Keep Climbing</p>
                <p className="text-sm text-gray-400 max-w-xs">
                  Type each word to climb one rung. Every 10 rungs the lava speeds up — a lot. Words get longer too.
                </p>
                {best > 0 && <p className="text-xs font-mono text-amber-400 mt-2">Best: {best} rungs</p>}
              </div>
              <Button onClick={startGame} size="lg" className="gap-2"><Flame size={16} /> Start Climbing</Button>
              {/* Level speed guide */}
              <div className="grid grid-cols-6 gap-1 text-center mt-1">
                {[1,2,3,4,5,6].map(lvl => (
                  <div key={lvl}>
                    <span className="text-[10px] font-bold font-mono" style={{ color: LVL_COLORS[lvl] }}>Lv{lvl}</span>
                    <p className="text-[9px] text-gray-500 font-mono">{(3.5+(lvl-1)*2.8).toFixed(1)}/s</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dead */}
          {gs === "dead" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/75 backdrop-blur-sm">
              <span className="text-5xl">🌋</span>
              <div className="text-center">
                <p className="text-2xl font-bold text-white">Lava Got You</p>
                <p className="text-gray-400 text-sm mt-1">
                  Height <span className="font-mono text-primary font-bold">{height}</span> · Level <span className="font-mono" style={{ color: lvlColor }}>{level}</span>
                </p>
                {height > 0 && height >= best && (
                  <p className="text-xs font-mono text-amber-400 mt-1.5">🏆 Personal best!</p>
                )}
              </div>
              <Button onClick={startGame} className="gap-2"><RefreshCw size={14} /> Try Again</Button>
            </div>
          )}
        </div>

        {/* Input */}
        {gs === "playing" && (
          <input
            ref={inputRef}
            value={input}
            onChange={handleInput}
            placeholder={`type "${word}"…`}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            className={cn(
              "w-full px-5 py-4 rounded-xl border bg-card font-mono text-xl text-center outline-none",
              "focus:ring-2 transition placeholder:text-muted-foreground/20",
              danger
                ? "ring-2 ring-red-500/60 border-red-500/40 focus:ring-red-500/60"
                : "border-border focus:ring-primary/50"
            )}
          />
        )}
      </div>

      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 15%,55%{transform:translateX(-7px)} 35%,75%{transform:translateX(7px)} }
        @keyframes fadeInDrop { from{opacity:0;transform:translateX(-50%) translateY(-8px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
      `}</style>
    </main>
  );
}
