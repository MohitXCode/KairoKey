"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { RotateCcw, ChevronLeft, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

// ── Word lists by difficulty ───────────────────────────────────
const EASY_WORDS = [
  "the","and","for","are","but","not","you","all","can","her","was","one","our",
  "had","him","his","how","its","may","new","now","old","see","two","way","who",
  "boy","did","get","has","let","man","put","say","she","too","use","dad","far",
  "got","pay","run","sit","try","win","ask","big","cut","day","end","few","got",
];
const MEDIUM_WORDS = [
  "about","after","again","below","could","every","first","found","great","hands",
  "house","large","light","might","never","other","place","plant","point","right",
  "small","sound","spell","still","study","their","there","these","thing","think",
  "three","under","where","which","while","world","would","write","years","young",
  "build","carry","catch","cause","check","clean","clear","close","color","cover",
];
const HARD_WORDS = [
  "according","beautiful","community","completely","consider","continue","different",
  "everything","experience","following","generally","important","including","knowledge",
  "language","necessary","particular","political","population","possible","problems",
  "questions","remember","sometimes","statement","structure","themselves","therefore",
  "throughout","together","understood","university","something","available","certainly",
];

const GAME_DURATION = 60; // seconds

function getWordPool(score: number): string[] {
  if (score < 10) return EASY_WORDS;
  if (score < 25) return [...EASY_WORDS, ...MEDIUM_WORDS];
  return [...MEDIUM_WORDS, ...HARD_WORDS];
}

function pickNext(pool: string[], exclude: string): string {
  const candidates = pool.filter(w => w !== exclude);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

type GameState = "idle" | "playing" | "over";

export default function SpeedBurstGame() {
  const [gameState, setGameState]   = useState<GameState>("idle");
  const [currentWord, setCurrentWord] = useState("");
  const [typed, setTyped]           = useState("");
  const [score, setScore]           = useState(0);
  const [timeLeft, setTimeLeft]     = useState(GAME_DURATION);
  const [streak, setStreak]         = useState(0);
  const [flashCorrect, setFlashCorrect] = useState(false);
  const [flashWrong, setFlashWrong]     = useState(false);
  const [bestScore, setBestScore]   = useState(0);

  const scoreRef    = useRef(0);
  const streakRef   = useRef(0);
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const inputRef    = useRef<HTMLInputElement>(null);
  const wordRef     = useRef("");

  const nextWord = useCallback((currentScore: number, prev: string) => {
    const pool = getWordPool(currentScore);
    const w = pickNext(pool, prev);
    wordRef.current = w;
    setCurrentWord(w);
  }, []);

  const startGame = useCallback(() => {
    scoreRef.current  = 0;
    streakRef.current = 0;
    setScore(0);
    setStreak(0);
    setTyped("");
    setTimeLeft(GAME_DURATION);
    setGameState("playing");
    nextWord(0, "");

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setGameState("over");
          setBestScore(b => Math.max(b, scoreRef.current));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimeout(() => inputRef.current?.focus(), 50);
  }, [nextWord]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const word = wordRef.current;

    // Wrong prefix — flash wrong
    if (!word.startsWith(val) && val.length > 0) {
      setFlashWrong(true);
      setTimeout(() => setFlashWrong(false), 200);
      // Don't update typed — block bad char
      return;
    }

    setTyped(val);

    // Correct full word
    if (val === word) {
      scoreRef.current++;
      streakRef.current++;
      setScore(scoreRef.current);
      setStreak(streakRef.current);
      setFlashCorrect(true);
      setTimeout(() => setFlashCorrect(false), 180);
      setTyped("");
      nextWord(scoreRef.current, word);
    }
  }, [nextWord]);

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const timerPercent = (timeLeft / GAME_DURATION) * 100;
  const timerColor = timeLeft <= 10
    ? "bg-rose-500"
    : timeLeft <= 20
    ? "bg-amber-500"
    : "bg-emerald-500";

  const wpm = gameState === "playing" && timeLeft < GAME_DURATION
    ? Math.round(score / ((GAME_DURATION - timeLeft) / 60))
    : 0;

  // Highlight correctly typed prefix
  const matchLen  = currentWord.startsWith(typed) ? typed.length : 0;
  const correct   = currentWord.slice(0, matchLen);
  const remaining = currentWord.slice(matchLen);

  return (
    <div className="min-h-screen bg-background pt-16 pb-12">
      <div className="container-main py-8 max-w-2xl mx-auto">
        {/* Back */}
        <Link href="/games" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ChevronLeft size={14} /> All Games
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Zap size={22} className="text-amber-400" />
            Speed Burst
          </h1>
          <p className="text-sm text-muted-foreground font-mono mt-1">
            Type as many words as possible in {GAME_DURATION} seconds.
          </p>
        </div>

        {/* Timer bar */}
        <div className="h-2 rounded-full bg-muted mb-6 overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-1000", timerColor)}
            style={{ width: `${timerPercent}%` }}
          />
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="rounded-lg border border-border bg-card/60 p-3 text-center">
            <div className="text-2xl font-bold font-mono">{gameState === "playing" ? timeLeft : gameState === "over" ? 0 : GAME_DURATION}</div>
            <div className="text-xs text-muted-foreground mt-0.5">seconds</div>
          </div>
          <div className="rounded-lg border border-border bg-card/60 p-3 text-center">
            <div className="text-2xl font-bold font-mono text-amber-400">{score}</div>
            <div className="text-xs text-muted-foreground mt-0.5">words</div>
          </div>
          <div className="rounded-lg border border-border bg-card/60 p-3 text-center">
            <div className="text-2xl font-bold font-mono text-emerald-400">
              {gameState === "playing" ? wpm || "—" : gameState === "over" ? Math.round(score / 1) : "—"}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">est. WPM</div>
          </div>
        </div>

        {/* Game area */}
        {gameState === "playing" ? (
          <div className={cn(
            "rounded-xl border bg-card/80 p-12 flex flex-col items-center gap-8 transition-all duration-150",
            flashCorrect && "bg-emerald-500/10 border-emerald-500/40",
            flashWrong   && "bg-rose-500/10 border-rose-500/40",
            !flashCorrect && !flashWrong && "border-border"
          )}>
            {/* Word display */}
            <div className="text-5xl md:text-6xl font-bold font-mono tracking-tight select-none">
              <span className="text-amber-400">{correct}</span>
              <span className="text-foreground/80">{remaining}</span>
            </div>

            {/* Streak */}
            {streak > 2 && (
              <div className="text-sm font-mono text-amber-400/80">
                🔥 {streak} word streak
              </div>
            )}

            {/* Input */}
            <input
              ref={inputRef}
              value={typed}
              onChange={handleInput}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="start typing..."
              className="w-full max-w-sm px-5 py-3 rounded-lg border border-border bg-background font-mono text-lg text-center text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all"
              id="speed-burst-input"
            />
          </div>
        ) : gameState === "over" ? (
          <div className="rounded-xl border border-border bg-card/80 p-12 flex flex-col items-center gap-6 text-center">
            <div>
              <div className="text-muted-foreground text-sm font-mono mb-1">Time&apos;s up!</div>
              <div className="text-6xl font-bold text-amber-400 mb-1">{score}</div>
              <div className="text-muted-foreground text-sm">words typed</div>
            </div>
            {bestScore > 0 && (
              <div className="text-sm font-mono text-muted-foreground">
                Best: <span className="text-foreground">{bestScore}</span>
              </div>
            )}
            <Button id="speed-burst-play-again" onClick={startGame} className="px-8">
              <RotateCcw size={15} className="mr-2" /> Play Again
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card/80 p-12 flex flex-col items-center gap-8">
            <p className="text-muted-foreground text-sm text-center max-w-xs">
              Type the displayed word as fast as you can. A new word appears instantly when you complete one. You have {GAME_DURATION} seconds.
            </p>
            <Button id="speed-burst-start" onClick={startGame} size="lg" className="px-10">
              Start Game
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
