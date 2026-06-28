"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Heart, RefreshCw, ChevronLeft, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── Word banks ──────────────────────────────────────────────────
const W_EASY   = ["cat","dog","run","fly","big","hop","cup","red","hot","sun","box","key","log","cap","fox","jam","mop","pan","tip","van","arm","ace","bat","bit","cog","dip","fog","gut","hug","ivy"];
const W_MEDIUM = ["blast","spark","flame","quick","light","brave","sharp","drive","storm","press","track","blend","reach","train","clock","dance","field","grasp","knife","lodge","might","ocean","pause","quiet","raise","score","teach","vault","water","yield"];
const W_HARD   = ["explode","defense","combine","complex","crucial","declare","dynamic","extreme","forward","generic","harmful","inspect","justice","kitchen","monitor","natural","obvious","pattern","resolve","surface","thunder","uniform","venture","warrior","digital","fragile","gravity","impulse","lattice","cascade"];

const LANES = 5;
const BASE_X = 7; // % from left where base wall is

interface ZombieData {
  id: number;
  word: string;
  x: number;        // % from left (100 → BASE_X)
  lane: number;     // 0–4
  speed: number;    // % per second
  state: "alive" | "dying" | "breached";
  dieAt: number | null;
}

type GS = "idle" | "playing" | "dead";

interface WaveCfg {
  spawnMs: number;
  speed: number;
  maxAlive: number;
  pool: string[];
  killGoal: number;
}

function waveCfg(w: number): WaveCfg {
  return {
    spawnMs:  Math.max(700, 2600 - w * 220),
    speed:    Math.min(7 + w * 1.3, 22),
    maxAlive: Math.min(2 + Math.floor(w * 0.7), 8),
    pool:     w <= 2 ? W_EASY : w <= 5 ? [...W_EASY, ...W_MEDIUM] : [...W_MEDIUM, ...W_HARD],
    killGoal: 6 + w * 2,
  };
}

let zid = 0;
const laneY = (lane: number) => 8 + lane * 18; // % from top per lane

export default function ZombieMarchGame() {
  const [gs, setGs]           = useState<GS>("idle");
  const [zombies, setZombies] = useState<ZombieData[]>([]);
  const [hp, setHp]           = useState(3);
  const [wave, setWave]       = useState(1);
  const [score, setScore]     = useState(0);
  const [kills, setKills]     = useState(0);
  const [input, setInput]     = useState("");
  const [shaking, setShaking] = useState(false);
  const [baseFlash, setBaseFlash] = useState(false);
  const [waveMsg, setWaveMsg] = useState("");
  const [showWaveMsg, setShowWaveMsg] = useState(false);

  // ── Refs (used inside RAF / intervals) ───────────────────────
  const gsRef        = useRef<GS>("idle");
  const hpRef        = useRef(3);
  const waveRef      = useRef(1);
  const scoreRef     = useRef(0);
  const killsRef     = useRef(0);
  const zombiesRef   = useRef<ZombieData[]>([]);
  const lastTsRef    = useRef(0);
  const rafRef       = useRef<number>();
  const spawnRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef     = useRef<HTMLInputElement>(null);

  useEffect(() => { gsRef.current = gs; }, [gs]);

  const stopAll = useCallback(() => {
    if (rafRef.current)  cancelAnimationFrame(rafRef.current);
    if (spawnRef.current) clearInterval(spawnRef.current);
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  // ── Screen shake + flash helpers ─────────────────────────────
  const shake = () => { setShaking(true); setTimeout(() => setShaking(false), 480); };
  const flash = () => { setBaseFlash(true); setTimeout(() => setBaseFlash(false), 500); };

  // ── End game ─────────────────────────────────────────────────
  const endGame = useCallback(() => {
    stopAll();
    gsRef.current = "dead";
    setGs("dead");
  }, [stopAll]);

  // ── Breach handler ───────────────────────────────────────────
  const onBreach = useCallback((n: number) => {
    shake(); flash();
    const next = Math.max(0, hpRef.current - n);
    hpRef.current = next;
    setHp(next);
    if (next <= 0) endGame();
  }, [endGame]);

  // ── RAF game loop ─────────────────────────────────────────────
  const gameLoop = useCallback((ts: number) => {
    if (gsRef.current !== "playing") return;

    const delta = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0;
    lastTsRef.current = ts;

    let breachers = 0;

    setZombies(prev => {
      const next: ZombieData[] = [];

      for (const z of prev) {
        // Remove dying zombies after 350 ms
        if (z.state === "dying") {
          if (z.dieAt && ts - z.dieAt > 350) continue;
          next.push(z);
          continue;
        }
        if (z.state === "breached") continue; // already removed via timeout

        // Move
        const nx = z.x - z.speed * delta;
        if (nx <= BASE_X) {
          breachers++;
          // Schedule removal
          const zid_ = z.id;
          setTimeout(() => setZombies(p => p.filter(z2 => z2.id !== zid_)), 200);
          next.push({ ...z, x: BASE_X, state: "breached" });
        } else {
          next.push({ ...z, x: nx });
        }
      }

      zombiesRef.current = next;
      return next;
    });

    if (breachers > 0) {
      // Defer to avoid state-batching conflict inside setState
      setTimeout(() => onBreach(breachers), 0);
    }

    rafRef.current = requestAnimationFrame(gameLoop);
  }, [onBreach]);

  // ── Wave-up logic ─────────────────────────────────────────────
  const waveUp = useCallback((nextWave: number) => {
    const label = `Wave ${nextWave - 1} cleared!`;
    setWaveMsg(label); setShowWaveMsg(true);
    setTimeout(() => setShowWaveMsg(false), 1600);

    waveRef.current = nextWave;
    killsRef.current = 0;
    setWave(nextWave);
    setKills(0);

    // Restart spawner at new wave speed
    if (spawnRef.current) clearInterval(spawnRef.current);
    const cfg = waveCfg(nextWave);
    spawnRef.current = setInterval(() => spawnZombie(nextWave, cfg), cfg.spawnMs);
  }, []); // eslint-disable-line

  // ── Spawn a single zombie ─────────────────────────────────────
  const spawnZombie = (waveNum: number, cfg: WaveCfg) => {
    if (gsRef.current !== "playing") return;
    const alive = zombiesRef.current.filter(z => z.state === "alive");
    if (alive.length >= cfg.maxAlive) return;

    const usedLanes = new Set(alive.map(z => z.lane));
    const free = Array.from({ length: LANES }, (_, i) => i).filter(l => !usedLanes.has(l));
    const lane = free.length > 0 ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * LANES);
    const word = cfg.pool[Math.floor(Math.random() * cfg.pool.length)];

    const z: ZombieData = { id: zid++, word, x: 96, lane, speed: cfg.speed, state: "alive", dieAt: null };
    setZombies(p => { const n = [...p, z]; zombiesRef.current = n; return n; });
  };

  // ── Start game ───────────────────────────────────────────────
  const startGame = () => {
    stopAll();
    zid = 0;
    hpRef.current = 3; waveRef.current = 1; scoreRef.current = 0; killsRef.current = 0;
    setHp(3); setWave(1); setScore(0); setKills(0); setInput("");
    setZombies([]); zombiesRef.current = [];
    lastTsRef.current = 0;
    gsRef.current = "playing";
    setGs("playing");

    const cfg = waveCfg(1);
    spawnRef.current = setInterval(() => spawnZombie(1, cfg), cfg.spawnMs);
    rafRef.current = requestAnimationFrame(gameLoop);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // ── Input handler ─────────────────────────────────────────────
  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, "");
    setInput(val);

    const match = zombiesRef.current.find(z => z.state === "alive" && z.word === val);
    if (!match) return;

    setInput("");
    const now = performance.now();

    // Mark dying
    setZombies(p => {
      const n = p.map(z => z.id === match.id ? { ...z, state: "dying" as const, dieAt: now } : z);
      zombiesRef.current = n;
      return n;
    });

    const pts = Math.round(match.word.length * 12 * (1 + waveRef.current * 0.12));
    scoreRef.current += pts;
    setScore(s => s + pts);

    const newKills = killsRef.current + 1;
    killsRef.current = newKills;
    setKills(newKills);

    const cfg = waveCfg(waveRef.current);
    if (newKills >= cfg.killGoal) {
      waveUp(waveRef.current + 1);
    }
  };

  // ── Render ────────────────────────────────────────────────────
  const matchId = input.length > 0
    ? zombiesRef.current.find(z => z.state === "alive" && z.word.startsWith(input))?.id ?? null
    : null;

  const cfg = waveCfg(wave);

  return (
    <main className="min-h-screen bg-background pb-24">
      <div className="container-main pt-6">
        <Link href="/games" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition">
          <ChevronLeft size={14} /> All Games
        </Link>
      </div>

      <div className={cn("container-main max-w-3xl py-6", shaking && "animate-[shake_0.45s_ease-in-out]")}>
        {/* Header */}
        <div className="text-center mb-6">
          <p className="eyebrow mb-1">Zombie March</p>
          <h1 className="text-4xl font-bold tracking-tight mb-2">Hold the Line</h1>
          <p className="text-muted-foreground text-sm">
            Type each zombie&apos;s word to stop it. Don&apos;t let them reach your base.
          </p>
        </div>

        {/* HUD */}
        {gs !== "idle" && (
          <div className="flex items-center justify-between mb-4 px-1">
            <div className="flex gap-1.5">
              {[0,1,2].map(i => (
                <Heart key={i} size={18} className={i < hp ? "text-red-400 fill-red-400" : "text-muted-foreground/20"} />
              ))}
            </div>
            <div className="flex gap-5 font-mono text-sm">
              <span className="text-muted-foreground">Wave <span className="text-foreground font-bold">{wave}</span></span>
              <span className="text-muted-foreground">Kills <span className="text-green-400 font-bold">{kills}/{cfg.killGoal}</span></span>
            </div>
            <span className="font-mono text-sm text-muted-foreground">
              Score <span className="text-primary font-bold">{score.toLocaleString()}</span>
            </span>
          </div>
        )}

        {/* Arena */}
        <div
          className="relative rounded-2xl border border-border/40 overflow-hidden mb-4"
          style={{ height: "360px", background: "#050709" }}
        >
          {/* Star field */}
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: "radial-gradient(1px 1px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 60% 70%, #fff, transparent), radial-gradient(1px 1px at 80% 15%, #fff, transparent), radial-gradient(1px 1px at 40% 85%, #fff, transparent), radial-gradient(1px 1px at 10% 60%, #fff, transparent), radial-gradient(1px 1px at 90% 45%, #fff, transparent)",
          }} />

          {/* Spawn side indicator */}
          <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-red-400/60 tracking-widest" style={{ writingMode: "vertical-rl" }}>
            ← THREAT
          </div>

          {/* Base wall */}
          <div
            className={cn(
              "absolute top-0 bottom-0 w-px transition-colors duration-100",
              baseFlash ? "bg-red-500 shadow-[0_0_12px_#ef4444]" : "bg-primary/50 shadow-[0_0_6px_var(--color-primary)]"
            )}
            style={{ left: `${BASE_X}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
            style={{ left: `${BASE_X}%` }}
          >
            <Shield size={18} className={cn("transition-colors", baseFlash ? "text-red-500" : "text-primary/70")} />
          </div>

          {/* Zombies */}
          {zombies.map(z => {
            const isMatch = z.id === matchId;
            const dying   = z.state === "dying";
            return (
              <div
                key={z.id}
                className="absolute flex flex-col items-center gap-0.5 pointer-events-none"
                style={{
                  left: `${z.x}%`,
                  top:  `${laneY(z.lane)}%`,
                  transform: `translateX(-50%) ${dying ? "scale(1.5)" : "scale(1)"}`,
                  opacity: dying ? 0 : 1,
                  transition: dying ? "opacity 0.3s, transform 0.3s" : "none",
                  willChange: "left",
                }}
              >
                {/* Word tag */}
                <div
                  className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap"
                  style={{
                    background: isMatch ? "#6d28d920" : "#00000099",
                    border:     `1px solid ${isMatch ? "#a78bfa" : "#ffffff18"}`,
                  }}
                >
                  <span style={{ color: "#a78bfa" }}>{z.word.slice(0, input.length)}</span>
                  <span style={{ color: isMatch ? "#e5e7eb" : "#9ca3af" }}>{z.word.slice(input.length)}</span>
                </div>
                {/* Emoji */}
                <span className="text-lg select-none leading-none" style={{ filter: dying ? "brightness(3)" : isMatch ? "brightness(1.5)" : "none" }}>
                  🧟
                </span>
              </div>
            );
          })}

          {/* Wave cleared toast */}
          {showWaveMsg && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-green-500/20 border border-green-500/40 text-green-400 font-mono text-sm font-bold animate-[fadeIn_0.3s_ease]">
              {waveMsg}
            </div>
          )}

          {/* Idle */}
          {gs === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
              <div className="text-center">
                <p className="text-5xl mb-3">🧟</p>
                <p className="text-xl font-bold text-white mb-1">Hold the Line</p>
                <p className="text-sm text-gray-400 max-w-xs">
                  Type each zombie&apos;s word to stop it. Let 3 through and your base falls.
                </p>
              </div>
              <Button onClick={startGame} size="lg">Deploy</Button>
              <p className="text-xs font-mono text-gray-500">
                <span className="text-purple-400">Purple</span> = your input matches that zombie
              </p>
            </div>
          )}

          {/* Dead */}
          {gs === "dead" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/75 backdrop-blur-sm">
              <span className="text-5xl">💀</span>
              <div className="text-center">
                <p className="text-2xl font-bold text-white">Base Destroyed</p>
                <p className="text-gray-400 text-sm mt-1">
                  Wave {wave} · <span className="font-mono">{score.toLocaleString()} pts</span>
                </p>
              </div>
              <Button onClick={startGame} className="gap-2">
                <RefreshCw size={14} /> Redeploy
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
            placeholder="type zombie word…"
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            className={cn(
              "w-full px-5 py-4 rounded-xl border bg-card font-mono text-xl text-center outline-none",
              "focus:ring-2 focus:ring-primary/50 transition placeholder:text-muted-foreground/30",
              matchId !== null && "ring-2 ring-purple-500/50 border-purple-500/30"
            )}
          />
        )}
      </div>

      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 15%,55%{transform:translateX(-7px)} 35%,75%{transform:translateX(7px)} }
        @keyframes fadeIn { from{opacity:0;transform:translateX(-50%) translateY(-6px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
      `}</style>
    </main>
  );
}
