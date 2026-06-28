"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Heart, RotateCcw, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// ── Word bank ─────────────────────────────────────────────────
const WORDS = [
  "function", "return", "const", "import", "export", "async", "await",
  "render", "deploy", "commit", "branch", "merge", "rebase", "fetch",
  "query", "schema", "index", "cursor", "token", "cache", "proxy",
  "server", "client", "router", "layout", "module", "class", "object",
  "array", "string", "number", "boolean", "null", "void", "type",
  "interface", "extends", "generic", "abstract", "private", "public",
  "static", "final", "throw", "catch", "error", "promise", "resolve",
  "reject", "spread", "destruct", "closure", "hoisting", "scope",
  "prototype", "inherit", "compose", "pipeline", "stream", "buffer",
  "socket", "header", "payload", "request", "response", "status",
  "method", "endpoint", "webhook", "session", "cookie", "refresh",
  "migrate", "rollback", "seed", "fixture", "replica", "shard",
  "bucket", "region", "cluster", "container", "docker", "image",
  "volume", "network", "gateway", "firewall", "cipher", "encrypt",
  "decrypt", "hash", "salt", "mutex", "thread", "process", "signal",
  "event", "listener", "emitter", "publish", "subscribe", "channel",
  "message", "queue", "worker", "job", "cron", "schedule", "timeout",
  "interval", "debounce", "throttle", "batch", "chunk", "paginate",
  "offset", "limit", "filter", "sort", "group", "join", "union",
  "intersect", "diff", "patch", "version", "release", "hotfix",
];

function pickWord(used: Set<string>): string {
  const available = WORDS.filter((w) => !used.has(w));
  if (available.length === 0) {
    used.clear();
    return WORDS[Math.floor(Math.random() * WORDS.length)];
  }
  return available[Math.floor(Math.random() * available.length)];
}

// ── Falling word type ─────────────────────────────────────────
interface FallingWord {
  id: number;
  text: string;
  x: number;      // canvas x (px)
  y: number;      // canvas y (px)
  speed: number;  // px per frame
  hit: boolean;   // being destroyed
  hitFrame: number;
  missed: boolean;
}

// ── Game states ───────────────────────────────────────────────
type GameState = "idle" | "playing" | "over";

const CANVAS_W = 800;
const CANVAS_H = 500;
const FONT_SIZE = 18;
const MAX_WORDS = 7;
const SPAWN_INTERVAL_START = 1800;   // ms
const SPAWN_INTERVAL_MIN   = 700;
const SPEED_BASE = 0.8;
const LIVES_START = 3;
const HIT_DURATION = 18; // frames

export default function WordRainGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef   = useRef<GameState>("idle");
  const wordsRef   = useRef<FallingWord[]>([]);
  const scoreRef   = useRef(0);
  const livesRef   = useRef(LIVES_START);
  const inputRef   = useRef("");
  const frameRef   = useRef(0);
  const nextIdRef  = useRef(0);
  const spawnTimerRef  = useRef(0);
  const lastTimeRef    = useRef(0);
  const rafRef         = useRef<number>(0);
  const usedWordsRef   = useRef(new Set<string>());
  const [displayScore, setDisplayScore] = useState(0);
  const [displayLives, setDisplayLives] = useState(LIVES_START);
  const [typedInput, setTypedInput]     = useState("");
  const [gameState, setGameState]       = useState<GameState>("idle");
  const [finalScore, setFinalScore]     = useState(0);
  const domInputRef = useRef<HTMLInputElement>(null);

  // ── Spawn a new word ─────────────────────────────────────────
  const spawnWord = useCallback(() => {
    const level = Math.floor(scoreRef.current / 8);
    const speed = SPEED_BASE + level * 0.12;
    const text  = pickWord(usedWordsRef.current);
    usedWordsRef.current.add(text);
    const textW = text.length * (FONT_SIZE * 0.6);
    const x = Math.random() * (CANVAS_W - textW - 20) + 10;

    wordsRef.current.push({
      id: nextIdRef.current++,
      text,
      x,
      y: -FONT_SIZE,
      speed,
      hit: false,
      hitFrame: 0,
      missed: false,
    });
  }, []);

  // ── Draw one frame ───────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid lines (subtle)
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < CANVAS_W; gx += 60) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_H);
      ctx.stroke();
    }

    // Danger zone at bottom
    const dangerY = CANVAS_H - 40;
    ctx.fillStyle = "rgba(239,68,68,0.08)";
    ctx.fillRect(0, dangerY, CANVAS_W, 40);
    ctx.strokeStyle = "rgba(239,68,68,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, dangerY);
    ctx.lineTo(CANVAS_W, dangerY);
    ctx.stroke();

    // Words
    ctx.font = `bold ${FONT_SIZE}px "JetBrains Mono", monospace`;
    const currentInput = inputRef.current.toLowerCase();

    for (const w of wordsRef.current) {
      if (w.hit) {
        // Explosion animation
        const progress = w.hitFrame / HIT_DURATION;
        const alpha = 1 - progress;
        const scale = 1 + progress * 0.6;
        ctx.save();
        ctx.translate(w.x + (w.text.length * FONT_SIZE * 0.3), w.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#22d3ee"; // cyan burst
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 20;
        ctx.fillText(w.text, -(w.text.length * FONT_SIZE * 0.3), 0);
        ctx.restore();
        w.hitFrame++;
        continue;
      }

      // Dim matched prefix
      const prefixLen = currentInput.length > 0 && w.text.startsWith(currentInput)
        ? currentInput.length
        : 0;

      const isTarget = w.text.startsWith(currentInput) && currentInput.length > 0;
      const isClose  = w.y > CANVAS_H * 0.6;

      // Glow for target word
      if (isTarget) {
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 12;
      } else if (isClose) {
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
      }

      // Draw letter by letter
      let offsetX = w.x;
      for (let i = 0; i < w.text.length; i++) {
        const ch = w.text[i];
        if (i < prefixLen) {
          ctx.fillStyle = "#22d3ee"; // typed prefix = cyan
        } else if (isClose) {
          ctx.fillStyle = "#fca5a5"; // danger = light red
        } else {
          ctx.fillStyle = "#e2e8f0"; // default = off-white
        }
        ctx.fillText(ch, offsetX, w.y);
        offsetX += ctx.measureText(ch).width;
      }

      ctx.shadowBlur = 0;
    }
  }, []);

  // ── Game loop ─────────────────────────────────────────────────
  const loop = useCallback((ts: number) => {
    if (stateRef.current !== "playing") return;

    const dt = ts - lastTimeRef.current;
    lastTimeRef.current = ts;
    frameRef.current++;

    // Spawn
    spawnTimerRef.current += dt;
    const level = Math.floor(scoreRef.current / 8);
    const spawnInterval = Math.max(
      SPAWN_INTERVAL_MIN,
      SPAWN_INTERVAL_START - level * 120
    );
    if (spawnTimerRef.current >= spawnInterval && wordsRef.current.filter(w => !w.hit && !w.missed).length < MAX_WORDS) {
      spawnTimerRef.current = 0;
      spawnWord();
    }

    // Move words
    const toRemove: number[] = [];
    for (const w of wordsRef.current) {
      if (w.hit) {
        if (w.hitFrame >= HIT_DURATION) toRemove.push(w.id);
        continue;
      }
      w.y += w.speed;

      if (w.y > CANVAS_H + FONT_SIZE) {
        // Missed!
        w.missed = true;
        toRemove.push(w.id);
        livesRef.current = Math.max(0, livesRef.current - 1);
        setDisplayLives(livesRef.current);
        if (livesRef.current === 0) {
          endGame();
          return;
        }
      }
    }
    wordsRef.current = wordsRef.current.filter(w => !toRemove.includes(w.id));

    draw();
    rafRef.current = requestAnimationFrame(loop);
  }, [draw, spawnWord]);

  const endGame = useCallback(() => {
    stateRef.current = "over";
    setGameState("over");
    setFinalScore(scoreRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const startGame = useCallback(() => {
    wordsRef.current = [];
    scoreRef.current = 0;
    livesRef.current = LIVES_START;
    inputRef.current = "";
    frameRef.current = 0;
    spawnTimerRef.current = 0;
    usedWordsRef.current.clear();
    nextIdRef.current = 0;
    setDisplayScore(0);
    setDisplayLives(LIVES_START);
    setTypedInput("");
    stateRef.current = "playing";
    setGameState("playing");
    lastTimeRef.current = performance.now();
    spawnWord();
    rafRef.current = requestAnimationFrame(loop);
    setTimeout(() => domInputRef.current?.focus(), 50);
  }, [loop, spawnWord]);

  // ── Input handling ────────────────────────────────────────────
  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase();
    inputRef.current = val;
    setTypedInput(val);

    // Check for match
    const match = wordsRef.current.find(w => !w.hit && w.text === val);
    if (match) {
      match.hit = true;
      match.hitFrame = 0;
      scoreRef.current++;
      setDisplayScore(scoreRef.current);
      inputRef.current = "";
      setTypedInput("");
    }
  }, []);

  // On space: try to match partial
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const val = inputRef.current.trim();
      const match = wordsRef.current.find(w => !w.hit && w.text === val);
      if (match) {
        match.hit = true;
        match.hitFrame = 0;
        scoreRef.current++;
        setDisplayScore(scoreRef.current);
      }
      inputRef.current = "";
      setTypedInput("");
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Draw idle screen
  useEffect(() => {
    if (gameState === "idle") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.font = `bold 22px "JetBrains Mono", monospace`;
      ctx.fillStyle = "#22d3ee";
      ctx.textAlign = "center";
      ctx.fillText("Press PLAY to start", CANVAS_W / 2, CANVAS_H / 2);
      ctx.textAlign = "left";
    }
  }, [gameState]);

  const levelDisplay = Math.floor(displayScore / 8) + 1;

  return (
    <div className="min-h-screen bg-background pt-16 pb-12">
      <div className="container-main py-8">
        {/* Back */}
        <Link href="/games" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ChevronLeft size={14} /> All Games
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Word Rain</h1>
            <p className="text-sm text-muted-foreground font-mono">
              Type falling words before they hit the ground. 3 lives.
            </p>
          </div>
          {gameState !== "idle" && (
            <div className="flex items-center gap-5">
              {/* Lives */}
              <div className="flex items-center gap-1">
                {Array.from({ length: LIVES_START }).map((_, i) => (
                  <Heart
                    key={i}
                    size={18}
                    className={i < displayLives ? "fill-rose-500 text-rose-500" : "text-muted-foreground/30"}
                  />
                ))}
              </div>
              {/* Score + Level */}
              <div className="text-right font-mono">
                <div className="text-xl font-bold text-foreground">{displayScore}</div>
                <div className="text-[11px] text-muted-foreground">Lv {levelDisplay}</div>
              </div>
            </div>
          )}
        </div>

        {/* Canvas */}
        <div className="relative rounded-xl overflow-hidden border border-border shadow-xl">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full"
            style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}
          />

          {/* Idle / Over overlay */}
          {(gameState === "idle" || gameState === "over") && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
              {gameState === "over" && (
                <div className="text-center mb-8">
                  <div className="text-muted-foreground font-mono text-sm mb-1">Game Over</div>
                  <div className="text-6xl font-bold mb-1">{finalScore}</div>
                  <div className="text-muted-foreground text-sm">words destroyed</div>
                  <div className="text-muted-foreground font-mono text-xs mt-1">
                    Level reached: {Math.floor(finalScore / 8) + 1}
                  </div>
                </div>
              )}
              <Button
                id="word-rain-play"
                onClick={startGame}
                className="px-8 py-3 text-base"
              >
                {gameState === "over" ? <><RotateCcw size={16} className="mr-2" />Play Again</> : "Play"}
              </Button>
            </div>
          )}
        </div>

        {/* Input */}
        {gameState === "playing" && (
          <div className="mt-4 flex gap-3">
            <input
              ref={domInputRef}
              value={typedInput}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Type a falling word..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="flex-1 px-4 py-3 rounded-lg border border-border bg-card font-mono text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all"
              id="word-rain-input"
            />
            <Button variant="outline" onClick={endGame} className="shrink-0">
              End
            </Button>
          </div>
        )}

        {/* How to play */}
        {gameState === "idle" && (
          <div className="mt-6 grid grid-cols-3 gap-4">
            {[
              { title: "Type", desc: "Type any visible word exactly" },
              { title: "Survive", desc: "Miss 3 words and it's over" },
              { title: "Level up", desc: "Every 8 words the speed increases" },
            ].map((tip) => (
              <div key={tip.title} className="rounded-lg border border-border bg-card/60 p-4 text-center">
                <div className="text-sm font-bold font-mono text-cyan-400 mb-1">{tip.title}</div>
                <div className="text-xs text-muted-foreground">{tip.desc}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
