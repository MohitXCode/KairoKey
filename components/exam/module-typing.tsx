"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface ModuleTypingProps {
  moduleIndex:   number;
  content:       string;
  duration_ms:   number;   // 15 * 60 * 1000
  onComplete:    (result: { wpm: number; accuracy: number; duration_ms: number; passages_completed: number }) => void;
  /** Incremented on each new passage load — used to reset state */
  passageKey:    number;
  paused:        boolean;  // True when a violation toast is showing
}

export function ModuleTyping({
  moduleIndex,
  content,
  duration_ms,
  onComplete,
  passageKey,
  paused,
}: ModuleTypingProps) {
  const [typed, setTyped]               = useState<string>("");
  const [startTime, setStartTime]       = useState<number>(Date.now());
  const [timeRemaining, setTimeRemaining] = useState<number>(duration_ms);
  const [finished, setFinished]         = useState(false);

  const inputRef        = useRef<HTMLInputElement>(null);
  const completedRef    = useRef(false);
  const startTimeRef    = useRef(Date.now());
  const typedRef        = useRef<string>("");
  const contentRef      = useRef(content);
  const pausedRef       = useRef(paused);
  const timerPausedAt   = useRef<number | null>(null);
  const remainingRef    = useRef(duration_ms);

  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { contentRef.current = content; }, [content]);

  // Reset on passageKey change
  useEffect(() => {
    setTyped("");
    typedRef.current = "";
    completedRef.current = false;
    setFinished(false);
    const now = Date.now();
    startTimeRef.current = now;
    setStartTime(now);
    inputRef.current?.focus({ preventScroll: true });
  }, [passageKey]);

  // Countdown timer (pauses when violation toast is active)
  useEffect(() => {
    const tick = setInterval(() => {
      if (pausedRef.current) return;
      setTimeRemaining(prev => {
        const next = Math.max(0, prev - 100);
        remainingRef.current = next;
        if (next === 0 && !completedRef.current) {
          completedRef.current = true;
          // Time's up — submit what was typed
          const finalTyped = typedRef.current;
          const dur = duration_ms;
          const wpm = Math.round((finalTyped.length / 5) / (dur / 60000));
          let correct = 0;
          const text = contentRef.current;
          for (let i = 0; i < Math.min(finalTyped.length, text.length); i++) {
            if (finalTyped[i] === text[i]) correct++;
          }
          const accuracy = text.length > 0
            ? Math.round((correct / text.length) * 100)
            : 0;
          setFinished(true);
          onComplete({ wpm, accuracy, duration_ms: dur, passages_completed: 1 });
        }
        return next;
      });
    }, 100);
    return () => clearInterval(tick);
  }, [duration_ms, onComplete]);

  // Focus hidden input
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Keydown handler
  useEffect(() => {
    if (finished) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || completedRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length > 1 && e.key !== "Backspace") return;
      e.preventDefault();

      const newTyped = e.key === "Backspace"
        ? typedRef.current.slice(0, -1)
        : typedRef.current + e.key;

      typedRef.current = newTyped;
      setTyped(newTyped);

      // Passage complete
      if (newTyped.length >= contentRef.current.length && !completedRef.current) {
        completedRef.current = true;
        const elapsed_ms = Date.now() - startTimeRef.current;
        const wpm = Math.round((newTyped.length / 5) / (elapsed_ms / 60000));
        let correct = 0;
        for (let i = 0; i < newTyped.length; i++) {
          if (newTyped[i] === contentRef.current[i]) correct++;
        }
        const accuracy = Math.round((correct / contentRef.current.length) * 100);
        setFinished(true);
        onComplete({ wpm, accuracy, duration_ms: elapsed_ms, passages_completed: 1 });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished, onComplete]);

  // Render chars
  const renderContent = useCallback(() => {
    return content.split("").map((char, i) => {
      let cls = "text-muted-foreground/40";
      if (i < typed.length) {
        cls = typed[i] === char
          ? "text-foreground"
          : "bg-red-100 text-red-600";
      }
      if (i === typed.length && !finished) {
        cls = "border-b-2 border-primary text-foreground";
      }
      return <span key={i} className={cls}>{char === "\n" ? <><br /></> : char}</span>;
    });
  }, [content, typed, finished]);

  const pct      = content.length > 0 ? Math.min(100, (typed.length / content.length) * 100) : 0;
  const secLeft  = Math.ceil(timeRemaining / 1000);
  const minLeft  = Math.floor(secLeft / 60);
  const secPart  = secLeft % 60;
  const timerRed = secLeft < 120;

  // Live WPM
  const elapsed = (Date.now() - startTime) / 60000;
  const liveWpm = elapsed > 0.1 ? Math.round((typed.length / 5) / elapsed) : 0;

  return (
    <div className="space-y-4">
      {/* Hidden input */}
      <input ref={inputRef} className="sr-only" readOnly aria-hidden tabIndex={-1} />

      {/* Timer + stats row */}
      <div className="flex items-center justify-between">
        <div className={`font-mono text-2xl font-bold tabular-nums ${timerRed ? "text-red-500" : "text-foreground"}`}>
          {String(minLeft).padStart(2, "0")}:{String(secPart).padStart(2, "0")}
        </div>
        <div className="flex items-center gap-6 text-xs font-mono text-muted-foreground">
          <span>{liveWpm} <span className="text-muted-foreground/50">WPM</span></span>
          <span>{content.length > 0 ? Math.round((Array.from(typed).filter((c, i) => c === content[i]).length / Math.max(typed.length, 1)) * 100) : 100}% <span className="text-muted-foreground/50">acc</span></span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary transition-all duration-75" style={{ width: `${pct}%` }} />
      </div>

      {/* Passage */}
      <div
        className="rounded-xl border border-border/60 bg-card/40 p-6 font-mono text-[15px] leading-[1.9] cursor-text min-h-[200px] select-none"
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        {renderContent()}
      </div>

      {timerRed && !finished && (
        <div className="flex items-center gap-2 text-red-500 text-xs font-mono animate-pulse">
          <AlertTriangle size={12} />
          Less than 2 minutes remaining in this module
        </div>
      )}

      <p className="text-[11px] text-muted-foreground/40 font-mono text-center">
        Type the text above — no mouse, no paste, no external tools
      </p>
    </div>
  );
}
