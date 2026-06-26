"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Timer, RotateCcw, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getRandomPrompt,
  type InterviewPrompt,
  type PromptCategory,
} from "@/lib/typing/interview-prompts";
import { useTypingSession } from "@/hooks/use-typing-session";
import { SessionResultPanel } from "@/components/session/session-result-panel";
import { cn } from "@/lib/utils";

interface InterviewInterfaceProps {
  category?: PromptCategory;
  difficulty?: "easy" | "medium" | "hard";
}

const DIFFICULTY_COLORS = {
  easy: "text-[--success-state]",
  medium: "text-[--warning-text]",
  hard: "text-destructive",
};

const CATEGORY_LABELS: Record<PromptCategory, string> = {
  algorithm: "Algorithm",
  "system-design": "System Design",
  "short-answer": "Short Answer",
  debugging: "Debugging",
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function InterviewInterface({ category, difficulty }: InterviewInterfaceProps) {
  const [prompt, setPrompt] = useState<InterviewPrompt>(() =>
    getRandomPrompt(category, difficulty)
  );
  const [timeLeft, setTimeLeft] = useState(prompt.timeSeconds);
  const [timerState, setTimerState] = useState<"idle" | "running" | "expired">("idle");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { status, position, wpm, accuracy, result, handleKeyPress, reset } =
    useTypingSession({
      passage: prompt.prompt,
      mode: "interview",
      onComplete: (res) => {
        if (timerRef.current) clearInterval(timerRef.current);
        // Save session
        fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "interview",
            wpm: res.wpm,
            accuracy: res.accuracy,
            duration_ms: res.durationMs,
            char_count: res.charCount,
            category_latency: res.categoryLatency,
            finger_latency: res.fingerLatency,
          }),
        }).catch(() => {});
      },
    });

  // Start timer on first keystroke
  useEffect(() => {
    if (status === "active" && timerState === "idle") {
      setTimerState("running");
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(timerRef.current!);
            setTimerState("expired");
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status, timerState]);

  // Keyboard capture
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status === "completed" || timerState === "expired") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab" || e.key === "Escape") return;
      e.preventDefault();
      handleKeyPress(e.key);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, timerState, handleKeyPress]);

  const handleNewPrompt = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const newPrompt = getRandomPrompt(category, difficulty);
    setPrompt(newPrompt);
    setTimeLeft(newPrompt.timeSeconds);
    setTimerState("idle");
    reset();
  }, [category, difficulty, reset]);

  const passage = prompt.prompt;

  if ((status === "completed" || timerState === "expired") && result) {
    return (
      <div className="container-main py-12">
        {timerState === "expired" && (
          <div className="callout callout-warning text-sm mb-6 flex items-center gap-2">
            <AlertCircle size={14} />
            <span>Time expired — session result based on what you typed.</span>
          </div>
        )}
        <SessionResultPanel result={result} mode="interview" onRetry={handleNewPrompt} />
      </div>
    );
  }

  const dangerZone = timeLeft <= 30 && timerState === "running";
  const warningZone = timeLeft <= 60 && timeLeft > 30 && timerState === "running";

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start gap-4 justify-between flex-wrap">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="square" className="text-xs">Interview Sim</Badge>
            <Badge
              variant="outline"
              className={cn("text-xs", DIFFICULTY_COLORS[prompt.difficulty])}
            >
              {prompt.difficulty}
            </Badge>
            <span className="eyebrow">{CATEGORY_LABELS[prompt.category]}</span>
          </div>
          <h2 className="font-display text-2xl">{prompt.title}</h2>
        </div>

        <div className="flex items-center gap-3">
          {/* Timer */}
          <div
            className={cn(
              "interview-timer flex items-center gap-1.5 font-mono text-lg tabular-nums px-3 py-1.5 border rounded",
              dangerZone && "danger",
              warningZone && "warning",
              !dangerZone && !warningZone && "border-border"
            )}
            aria-label={`Time remaining: ${formatTime(timeLeft)}`}
            aria-live="polite"
          >
            <Timer size={14} aria-hidden />
            {formatTime(timeLeft)}
          </div>

          <button
            onClick={handleNewPrompt}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <RotateCcw size={12} />
            New prompt
          </button>
        </div>
      </div>

      {/* Live stats */}
      {status === "active" && (
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="font-mono font-semibold text-lg tabular-nums">{wpm}</div>
            <div className="eyebrow">WPM</div>
          </div>
          <div className="text-center">
            <div className="font-mono font-semibold text-lg tabular-nums">{accuracy}%</div>
            <div className="eyebrow">ACC</div>
          </div>
          <div className="text-center">
            <div className="font-mono font-semibold text-lg tabular-nums">{position}</div>
            <div className="eyebrow">CHARS</div>
          </div>
        </div>
      )}

      {/* Typing surface */}
      <div
        ref={containerRef}
        tabIndex={0}
        role="textbox"
        aria-label="Interview typing area"
        aria-multiline
        className={cn(
          "typing-surface p-6 rounded min-h-40",
          "focus:outline-none focus:ring-2 focus:ring-ring/30",
          "cursor-text select-none",
          "whitespace-pre-wrap leading-[1.75] tracking-wide"
        )}
      >
        {passage.split("").map((char, i) => {
          let state: "correct" | "error" | "cursor" | "pending" = "pending";
          if (i < position) state = "correct";
          else if (i === position) state = "cursor";
          return (
            <span
              key={i}
              data-char-index={i}
              className={cn(
                state === "correct" && "char-correct",
                (state as string) === "error" && "char-error",
                state === "pending" && "char-pending",
                state === "cursor" && "char-cursor",
                char === "\n" && "block"
              )}
            >
              {char === " " ? "\u00A0" : char}
            </span>
          );
        })}
      </div>

      {timerState === "expired" && (
        <div className="callout callout-error text-sm flex items-center gap-2">
          <AlertCircle size={14} />
          Time&apos;s up! Press any key to see your results, or click New Prompt.
        </div>
      )}

      {status === "idle" && timerState === "idle" && (
        <p className="text-xs text-muted-foreground text-center font-mono">
          Timer starts when you begin typing · {formatTime(prompt.timeSeconds)} allotted
        </p>
      )}
    </div>
  );
}
