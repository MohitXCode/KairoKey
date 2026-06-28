"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { RefreshCw, ChevronLeft, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── Word banks by height milestone ──────────────────────────────
const W_EASY   = ["cat","dog","run","fly","big","hop","cup","red","hot","sun","box","key","log","cap","fox","jam","mop","pan","tip","van","arm","ace","bat","bit","fog","gut","hug","ivy","jet","keg"];
const W_MEDIUM = ["blast","spark","flame","quick","light","brave","sharp","drive","storm","press","track","blend","reach","train","clock","dance","field","grasp","knife","lodge","might","ocean","pause","quiet","raise","score","teach","vault","water","yield"];
const W_HARD   = ["explode","defense","combine","complex","crucial","declare","dynamic","extreme","forward","generic","harmful","inspect","justice","kitchen","monitor","natural","obvious","pattern","resolve","surface","thunder","uniform","venture","warrior","digital","fragile","gravity","impulse","lattice","cascade"];
const W_EXPERT = ["explosive","detonator","precision","combative","countdown","frequency","magnitude","calculate","decrement","terminate","eliminate","stabilize","accelerate","apparatus","trajectory","dismantle","calibrate","orchestrate","disruptive","fragmentary"];

function wordPool(h: number): string[] {
  if (h < 15)  return W_EASY;
  if (h < 35)  return [...W_EASY, ...W_MEDIUM];
  if (h < 65)  return [...W_MEDIUM, ...W_HARD];
  return [...W_HARD, ...W_EXPERT];
}

// Lava speed: % of gap consumed per second
function lavaSpeed(h: number): number {
  return Math.min(4 + Math.floor(h / 10) * 0.9, 20);
}

// How much gap typing a word restores
function climbReward(h: number): number {
  return Math.max(7, 22 - Math.floor(h / 18) * 2);
}

function pick(pool: string[], exclude: string): string {
  const c = pool.filter(w => w !== exclude);
  return c[Math.floor(Math.random() * c.length)];
}

type GS = "idle" | "playing" | "dead";

const INITIAL_GAP = 68; // % gap the player starts with

export default function LavaClimbGame() {
  const [gs, setGs]             = useState<GS>("idle");
  const [height, setHeight]     = useState(0);
  const [gap, setGap]           = useState(INITIAL_GAP);
  const [word, setWord]         = useState("");
  const [input, setInput]       = useState("");
  const [best, setBest]         = useState(0);
  const [shaking, setShaking]   = useState(false);
  const [climbed, setClimbed]   = useState(false); // flash on climb

  const gsRef      = useRef<GS>("idle");
  const heightRef  = useRef(0);
  const gapRef     = useRef(INITIAL_GAP);
  const wordRef    = useRef("");
  const lastTsRef  = useRef(0);
  const rafRef     = useRef<number>();
  const inputRef   = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBest(parseInt(localStorage.getItem("kk_lava_best") ?? "0"));
  }, []);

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
      // Dead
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
    heightRef.current = 0; gapRef.current = INITIAL_GAP; lastTsRef.current = 0;
    gsRef.current = "playing";
    const w = pick(wordPool(0), "");
    wordRef.current = w;
    setHeight(0); setGap(INITIAL_GAP); setWord(w); setInput(""); setGs("playing");
    rafRef.current = requestAnimationFrame(gameLoop);
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, "");
    setInput(val);
    if (val !== wordRef.current) return;

    // Climb!
    setInput("");
    const newH = heightRef.current + 1;
    heightRef.current = newH;
    setHeight(newH);

    const reward = climbReward(newH);
    const newGap = Math.min(100, gapRef.current + reward);
    gapRef.current = newGap;
    setGap(newGap);

    const next = pick(wordPool(newH), wordRef.current);
    wordRef.current = next;
    setWord(next);

    // Flash climbed animation
    setClimbed(true);
    setTimeout(() => setClimbed(false), 200);
  };

  // Visual derived values
  const gapPct  = Math.max(0, Math.min(100, gap));
  const lavaPct = 100 - gapPct; // % of arena height filled by lava
  const danger  = gapPct < 22;
  const speed   = lavaSpeed(height).toFixed(1);

  // Climber y position: always just above lava surface
  const climberBottom = `${Math.max(2, gapPct + 1)}%`;
  const wordBottom    = `${Math.max(18, gapPct + 13)}%`;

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
            Type each word to climb a rung. The lava never stops rising.
          </p>
        </div>

        {/* Stats row */}
        <div className="flex justify-between items-center mb-4 font-mono text-sm px-1">
          <span className="text-muted-foreground">
            Height <span className="text-primary font-bold tabular-nums">{height}</span>
          </span>
          {best > 0 && (
            <span className="text-muted-foreground">
              Best <span className="text-amber-400 font-bold tabular-nums">{best}</span>
            </span>
          )}
          <span className="text-muted-foreground">
            Lava{" "}
            <span className={cn("font-bold tabular-nums", danger ? "text-red-400 animate-pulse" : "text-orange-400")}>
              {speed}/s
            </span>
          </span>
        </div>

        {/* Arena */}
        <div
          className="relative rounded-2xl border border-border/40 overflow-hidden mb-5 select-none"
          style={{ height: "420px" }}
        >
          {/* Sky */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, #060c1f 0%, #0f1f3d 60%, #1a2a1a 100%)" }} />

          {/* Stars */}
          <div className="absolute inset-0 opacity-40" style={{
            backgroundImage: [
              "radial-gradient(1px 1px at 15% 20%, #fff, transparent)",
              "radial-gradient(1px 1px at 35% 10%, #fff, transparent)",
              "radial-gradient(1px 1px at 55% 25%, #fff, transparent)",
              "radial-gradient(1px 1px at 75% 8%, #fff, transparent)",
              "radial-gradient(1px 1px at 90% 18%, #fff, transparent)",
              "radial-gradient(1px 1px at 25% 35%, #fff, transparent)",
              "radial-gradient(1px 1px at 65% 40%, #fff, transparent)",
            ].join(", "),
          }} />

          {/* Ladder */}
          {gs !== "idle" && (
            <>
              {/* Side poles */}
              <div className="absolute bg-amber-800/25 w-0.5" style={{ left: "calc(50% - 28px)", top: 0, bottom: `${lavaPct}%` }} />
              <div className="absolute bg-amber-800/25 w-0.5" style={{ left: "calc(50% + 28px)", top: 0, bottom: `${lavaPct}%` }} />
              {/* Rungs — 10 evenly spaced in visible area */}
              {Array.from({ length: 10 }).map((_, i) => {
                const rungBottom = (i + 1) * 9;
                if (rungBottom > gapPct + 5) return null;
                return (
                  <div key={i}
                    className="absolute bg-amber-800/30 h-px"
                    style={{ left: "calc(50% - 28px)", right: "calc(50% - 28px)", bottom: `${rungBottom}%` }}
                  />
                );
              })}
            </>
          )}

          {/* Lava body */}
          <div
            className="absolute inset-x-0 bottom-0"
            style={{
              height: `${lavaPct}%`,
              background: "linear-gradient(to top, #7f1d1d 0%, #dc2626 30%, #f97316 70%, #fbbf24 100%)",
              transition: "height 0.05s linear",
            }}
          />

          {/* Lava glow surface */}
          <div
            className="absolute inset-x-0 pointer-events-none"
            style={{
              bottom: `${gapPct - 1}%`,
              height: "20px",
              background: "linear-gradient(to right, #f97316aa, #fbbf24cc, #f97316aa)",
              filter: "blur(4px)",
            }}
          />

          {/* Danger overlay */}
          {danger && (
            <div className="absolute inset-0 pointer-events-none" style={{
              background: "radial-gradient(ellipse at bottom, #ef444420 0%, transparent 70%)",
            }} />
          )}

          {/* Gap safety bar (right side) */}
          {gs === "playing" && (
            <div className="absolute right-3 top-3 bottom-3 w-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="absolute bottom-0 left-0 right-0 rounded-full"
                style={{
                  height: `${gapPct}%`,
                  background: danger
                    ? "linear-gradient(to top, #ef4444, #f97316)"
                    : "linear-gradient(to top, #22c55e, #86efac)",
                  transition: "height 0.05s linear",
                }}
              />
            </div>
          )}

          {/* Climber */}
          {gs === "playing" && (
            <div
              className="absolute left-1/2 -translate-x-1/2"
              style={{
                bottom: climberBottom,
                transition: "bottom 0.12s cubic-bezier(.34,1.56,.64,1)",
              }}
            >
              <span
                className="text-3xl leading-none"
                style={{
                  filter: climbed ? "brightness(2) drop-shadow(0 0 8px #22c55e)" : "none",
                  transition: "filter 0.2s",
                }}
              >
                🧗
              </span>
            </div>
          )}

          {/* Current word label */}
          {gs === "playing" && (
            <div
              className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap"
              style={{
                bottom: wordBottom,
                transition: "bottom 0.12s cubic-bezier(.34,1.56,.64,1)",
              }}
            >
              <div
                className={cn(
                  "px-4 py-1.5 rounded-lg font-mono font-bold text-lg border transition-colors duration-200",
                  danger
                    ? "bg-red-900/70 border-red-500/60 text-red-200"
                    : "bg-black/70 border-white/15 text-white"
                )}
              >
                {input.length > 0 && word.startsWith(input) ? (
                  <>
                    <span className="text-purple-400">{word.slice(0, input.length)}</span>
                    <span>{word.slice(input.length)}</span>
                  </>
                ) : (
                  word
                )}
              </div>
            </div>
          )}

          {/* Idle */}
          {gs === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
              <div className="text-center">
                <p className="text-4xl mb-3">🧗</p>
                <p className="text-xl font-bold text-white mb-1">Keep Climbing</p>
                <p className="text-sm text-gray-400 max-w-xs">
                  Type the word shown to climb one rung. The lava rises endlessly — your fingers are your only escape.
                </p>
                {best > 0 && <p className="text-xs font-mono text-amber-400 mt-2">Best: {best} rungs</p>}
              </div>
              <Button onClick={startGame} size="lg" className="gap-2">
                <Flame size={16} /> Start Climbing
              </Button>
            </div>
          )}

          {/* Dead */}
          {gs === "dead" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/75 backdrop-blur-sm">
              <span className="text-5xl">🌋</span>
              <div className="text-center">
                <p className="text-2xl font-bold text-white">Lava Got You</p>
                <p className="text-gray-400 text-sm mt-1">
                  Height: <span className="font-mono text-primary font-bold">{height}</span> rungs
                </p>
                {height > 0 && height >= best && (
                  <p className="text-xs font-mono text-amber-400 mt-1.5">🏆 Personal best!</p>
                )}
              </div>
              <Button onClick={startGame} className="gap-2">
                <RefreshCw size={14} /> Try Again
              </Button>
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

      <style>{`@keyframes shake{0%,100%{transform:translateX(0)}15%,55%{transform:translateX(-7px)}35%,75%{transform:translateX(7px)}}`}</style>
    </main>
  );
}
