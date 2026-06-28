"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { RotateCcw, ChevronLeft, Crosshair, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── Passage pool — used for the accuracy challenge ────────────
const PASSAGES = [
  "the quick brown fox jumps over the lazy dog near the riverbank and runs away into the dark forest where shadows move and whispers echo through the trees",
  "every great developer you know got there by solving problems they were not qualified to solve until they did and kept pushing forward despite all doubt",
  "keyboard mastery is not about speed alone it is about building muscle memory so precise that each keystroke fires without a moment of conscious thought",
  "the best time to plant a tree was twenty years ago and the second best time is right now so start typing and never look at the keys again",
  "precision is the habit of hitting the right key at the right time with zero hesitation every character typed correctly builds a stronger neural pathway",
  "in a world driven by text the fastest typist is often the most effective communicator and every word per minute gained is a competitive advantage",
  "consistent practice over many months transforms clumsy typing into effortless flow the fingers learn the keyboard the way a musician learns their instrument",
  "focus on accuracy first and speed will follow naturally rushing creates errors errors create bad habits and bad habits are the enemy of real progress",
];

const GAME_DURATION = 90; // seconds

function pickPassage(exclude: string): string {
  const pool = PASSAGES.filter(p => p !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

type GameState = "idle" | "playing" | "over";

interface HitEffect {
  id: number;
  char: string;
  correct: boolean;
  x: number;
}

export default function AccuracyLaserGame() {
  const [gameState, setGameState]   = useState<GameState>("idle");
  const [passage, setPassage]       = useState("");
  const [position, setPosition]     = useState(0);
  const [combo, setCombo]           = useState(0);
  const [maxCombo, setMaxCombo]     = useState(0);
  const [correct, setCorrect]       = useState(0);
  const [total, setTotal]           = useState(0);
  const [timeLeft, setTimeLeft]     = useState(GAME_DURATION);
  const [effects, setEffects]       = useState<HitEffect[]>([]);
  const [laserFlash, setLaserFlash] = useState<"correct" | "wrong" | null>(null);
  const [score, setScore]           = useState(0);

  const comboRef    = useRef(0);
  const correctRef  = useRef(0);
  const totalRef    = useRef(0);
  const posRef      = useRef(0);
  const passageRef  = useRef("");
  const scoreRef    = useRef(0);
  const effectIdRef = useRef(0);
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef    = useRef<HTMLInputElement>(null);

  const addEffect = useCallback((char: string, isCorrect: boolean) => {
    const id = effectIdRef.current++;
    const x  = Math.random() * 80 + 10; // percent
    setEffects(prev => [...prev, { id, char, correct: isCorrect, x }]);
    setTimeout(() => {
      setEffects(prev => prev.filter(e => e.id !== id));
    }, 600);
  }, []);

  const startGame = useCallback(() => {
    const p = pickPassage("");
    passageRef.current = p;
    posRef.current     = 0;
    comboRef.current   = 0;
    correctRef.current = 0;
    totalRef.current   = 0;
    scoreRef.current   = 0;

    setPassage(p);
    setPosition(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrect(0);
    setTotal(0);
    setScore(0);
    setEffects([]);
    setTimeLeft(GAME_DURATION);
    setGameState("playing");

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setGameState("over");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (gameState !== "playing") return;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();

    const expected = passageRef.current[posRef.current];
    if (!expected) return; // passage complete

    totalRef.current++;
    setTotal(totalRef.current);

    if (e.key === expected) {
      // Correct
      comboRef.current++;
      correctRef.current++;
      // Score = 1 + bonus for combo
      const bonus = Math.floor(comboRef.current / 10);
      scoreRef.current += 1 + bonus;

      setCombo(comboRef.current);
      setMaxCombo(prev => Math.max(prev, comboRef.current));
      setCorrect(correctRef.current);
      setScore(scoreRef.current);
      setLaserFlash("correct");
      addEffect(expected, true);

      posRef.current++;
      setPosition(posRef.current);

      // Passage complete — load next
      if (posRef.current >= passageRef.current.length) {
        const next = pickPassage(passageRef.current);
        passageRef.current = next;
        posRef.current = 0;
        setPassage(next);
        setPosition(0);
      }
    } else {
      // Wrong
      comboRef.current = 0;
      setCombo(0);
      setLaserFlash("wrong");
      addEffect(e.key, false);
    }

    setTimeout(() => setLaserFlash(null), 150);
  }, [gameState, addEffect]);

  const timerPercent = (timeLeft / GAME_DURATION) * 100;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;

  // Visible window of passage (show 60 chars around position)
  const windowSize  = 60;
  const windowStart = Math.max(0, posRef.current - 20);
  const windowEnd   = Math.min(passage.length, windowStart + windowSize);
  const visibleText = passage.slice(windowStart, windowEnd);
  const cursorInWindow = posRef.current - windowStart;

  const comboMultiplier = Math.floor(combo / 10) + 1;

  return (
    <div
      className="min-h-screen bg-background pt-16 pb-12"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      style={{ outline: "none" }}
    >
      <div className="container-main py-8 max-w-3xl mx-auto">
        {/* Back */}
        <Link href="/games" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ChevronLeft size={14} /> All Games
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Crosshair size={22} className="text-rose-400" />
            Accuracy Laser
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            Every correct keystroke builds your combo. Miss once and it resets.
          </p>
        </div>

        {/* Timer bar */}
        <div className="h-1.5 rounded-full bg-muted mb-6 overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-1000",
              timeLeft <= 10 ? "bg-rose-500" : timeLeft <= 20 ? "bg-amber-500" : "bg-rose-400"
            )}
            style={{ width: `${timerPercent}%` }}
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-8">
          {[
            { label: "time",     value: gameState === "playing" ? timeLeft : 0, color: "" },
            { label: "score",    value: score,    color: "text-rose-400" },
            { label: "accuracy", value: `${accuracy}%`, color: accuracy >= 95 ? "text-emerald-400" : accuracy >= 80 ? "text-amber-400" : "text-rose-400" },
            { label: "combo",    value: combo,    color: combo > 0 ? "text-amber-400" : "text-muted-foreground" },
          ].map(stat => (
            <div key={stat.label} className="rounded-lg border border-border bg-card/60 p-3 text-center">
              <div className={cn("text-2xl font-bold font-mono", stat.color)}>{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        {gameState === "playing" && (
          <div
            className={cn(
              "relative rounded-xl border p-8 overflow-hidden transition-colors duration-100",
              laserFlash === "correct" && "border-emerald-500/60 bg-emerald-500/5",
              laserFlash === "wrong"   && "border-rose-500/60 bg-rose-500/8",
              !laserFlash              && "border-border bg-card/80"
            )}
          >
            {/* Flying effects */}
            {effects.map(eff => (
              <span
                key={eff.id}
                className={cn(
                  "absolute pointer-events-none text-sm font-mono font-bold animate-bounce",
                  eff.correct ? "text-emerald-400" : "text-rose-400"
                )}
                style={{ left: `${eff.x}%`, top: "12px", animationDuration: "0.5s" }}
              >
                {eff.correct ? eff.char : "✗"}
              </span>
            ))}

            {/* Combo indicator */}
            {combo > 0 && (
              <div className="absolute top-4 right-4 flex items-center gap-1.5">
                {combo >= 10 && (
                  <span className="text-xs font-mono text-amber-400">
                    ×{comboMultiplier}
                  </span>
                )}
                <span className={cn(
                  "flex items-center gap-1 text-xs font-mono font-bold",
                  combo >= 50 ? "text-amber-300" : combo >= 20 ? "text-amber-400" : "text-rose-400"
                )}>
                  <Flame size={12} />
                  {combo}
                </span>
              </div>
            )}

            {/* Laser beam */}
            <div className={cn(
              "h-0.5 w-full rounded mb-6 transition-colors duration-100",
              laserFlash === "correct" ? "bg-emerald-500 shadow-[0_0_12px_rgba(34,197,94,0.8)]" :
              laserFlash === "wrong"   ? "bg-rose-500   shadow-[0_0_12px_rgba(239,68,68,0.8)]"  :
              "bg-rose-500/30"
            )} />

            {/* Passage with cursor */}
            <div className="font-mono text-xl md:text-2xl leading-loose tracking-wide text-center select-none">
              {visibleText.split("").map((char, idx) => {
                const absIdx = windowStart + idx;
                let cls = "";
                if (absIdx < posRef.current) {
                  cls = "text-emerald-400";      // already typed
                } else if (absIdx === posRef.current) {
                  cls = "bg-rose-500 text-white rounded px-0.5 animate-pulse"; // cursor
                } else {
                  cls = "text-foreground/50";    // upcoming
                }
                return (
                  <span key={absIdx} className={cls}>
                    {char === " " && absIdx === posRef.current ? "·" : char}
                  </span>
                );
              })}
            </div>

            {/* Hidden input to capture focus on mobile */}
            <input
              ref={inputRef}
              className="opacity-0 absolute inset-0 w-full h-full cursor-default"
              readOnly
              onFocus={() => {/* keeps focus */}}
              id="accuracy-laser-hidden-input"
              tabIndex={0}
            />
          </div>
        )}

        {gameState === "over" && (
          <div className="rounded-xl border border-border bg-card/80 p-12 text-center flex flex-col items-center gap-6">
            <div>
              <div className="text-muted-foreground text-sm font-mono mb-1">Game Over</div>
              <div className="text-6xl font-bold text-rose-400 mb-2">{score}</div>
              <div className="text-muted-foreground text-sm">total score</div>
            </div>
            <div className="grid grid-cols-3 gap-4 w-full max-w-xs">
              <div className="text-center">
                <div className="text-lg font-bold font-mono text-amber-400">{maxCombo}</div>
                <div className="text-xs text-muted-foreground">max combo</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold font-mono text-emerald-400">{accuracy}%</div>
                <div className="text-xs text-muted-foreground">accuracy</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold font-mono">{correct}</div>
                <div className="text-xs text-muted-foreground">correct</div>
              </div>
            </div>
            <Button id="accuracy-laser-play-again" onClick={startGame} className="px-8">
              <RotateCcw size={15} className="mr-2" /> Play Again
            </Button>
          </div>
        )}

        {gameState === "idle" && (
          <div className="rounded-xl border border-border bg-card/80 p-12 flex flex-col items-center gap-8">
            <div className="grid grid-cols-3 gap-4 w-full max-w-md text-center">
              {[
                { title: "No cursor keys", desc: "Only character keys — no backspace" },
                { title: "Combo chain",    desc: "Every 10-hit chain = score multiplier" },
                { title: "Don't miss",     desc: "One wrong key resets your streak" },
              ].map(tip => (
                <div key={tip.title} className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="text-xs font-bold font-mono text-rose-400 mb-1">{tip.title}</div>
                  <div className="text-xs text-muted-foreground">{tip.desc}</div>
                </div>
              ))}
            </div>
            <Button id="accuracy-laser-start" onClick={startGame} size="lg" className="px-10">
              Start Game
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
