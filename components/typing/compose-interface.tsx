"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { BarChart2, RotateCcw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { KeystrokeEngine } from "@/lib/typing/keystroke-engine";
import type { SessionResult } from "@/lib/typing/keystroke-engine";
import { SessionResultPanel } from "@/components/session/session-result-panel";
import { cn } from "@/lib/utils";

const COMPOSE_PROMPTS = [
  "Describe your ideal solution to the N+1 database query problem. What patterns would you use, and why?",
  "Explain how you would design a rate limiter for a REST API with millions of requests per day.",
  "Write about the tradeoffs between a monolithic and microservices architecture for an early-stage startup.",
  "Describe the mental model you use when debugging a performance regression in production.",
  "Explain the concept of eventual consistency and when you would choose it over strong consistency.",
  "Describe how you would approach migrating a large PostgreSQL table with zero downtime.",
  "Explain the difference between authentication and authorization, and how you would implement both securely.",
  "Describe your process for writing a pull request that your team will review efficiently.",
];

export function ComposeInterface() {
  const [text, setText] = useState("");
  const [prompt] = useState(
    () => COMPOSE_PROMPTS[Math.floor(Math.random() * COMPOSE_PROMPTS.length)]
  );
  const [engineRef] = useState(() => new KeystrokeEngine(prompt));
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const statsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stats polling
  useEffect(() => {
    if (!started) return;
    statsIntervalRef.current = setInterval(() => {
      setWpm(Math.round(engineRef.currentWPM));
      setAccuracy(Math.round(engineRef.currentAccuracy));
    }, 500);
    return () => { if (statsIntervalRef.current) clearInterval(statsIntervalRef.current); };
  }, [started, engineRef]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newText = e.target.value;
      if (!started && newText.length > 0) {
        engineRef.start();
        setStarted(true);
      }
      setText(newText);

      // Process each character through the engine for diagnostics
      // For compose mode we track typing against the user's own text
      const diff = newText.length - text.length;
      if (diff === 1) {
        engineRef.processKey(newText[newText.length - 1]);
      } else if (diff < 0) {
        engineRef.processBackspace();
      }
    },
    [started, text, engineRef]
  );

  const handleFinish = useCallback(() => {
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    const res = engineRef.complete();
    setResult(res);
    // Save session
    fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "compose",
        wpm: res.wpm,
        accuracy: res.accuracy,
        duration_ms: res.durationMs,
        char_count: res.charCount,
        category_latency: res.categoryLatency,
        finger_latency: res.fingerLatency,
      }),
    }).catch(() => {});
  }, [engineRef]);

  const handleReset = useCallback(() => {
    setText("");
    setStarted(false);
    setResult(null);
    setWpm(0);
    setAccuracy(100);
    textareaRef.current?.focus();
  }, []);

  const handleDownload = useCallback(() => {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kairokey-compose-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [text]);

  if (result) {
    return (
      <div className="container-main py-12">
        <SessionResultPanel result={result} mode="compose" onRetry={handleReset} />
      </div>
    );
  }

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start gap-4 justify-between flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="square" className="text-xs">Compose Under Load</Badge>
          </div>
          <p className="text-muted-foreground text-sm max-w-xl">{prompt}</p>
        </div>
        <div className="flex items-center gap-2">
          {started && (
            <>
              <div className="text-center min-w-12">
                <div className="font-mono font-semibold text-lg tabular-nums">{wpm}</div>
                <div className="eyebrow">WPM</div>
              </div>
              <div className="text-center min-w-16">
                <div className="font-mono font-semibold text-lg tabular-nums">{wordCount}</div>
                <div className="eyebrow">WORDS</div>
              </div>
            </>
          )}
          {text.length > 0 && (
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <Download size={12} />
              Save
            </button>
          )}
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>
      </div>

      {/* Textarea */}
      <div className="typing-surface p-0 rounded overflow-hidden">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          placeholder="Start writing here — keystroke telemetry begins on your first character…"
          autoFocus
          className={cn(
            "w-full min-h-64 p-6 resize-none bg-transparent",
            "font-mono text-sm leading-[1.75] text-foreground",
            "placeholder:text-muted-foreground/50",
            "focus:outline-none"
          )}
          aria-label="Compose area — type your response here"
          aria-describedby="compose-hint"
          spellCheck={false}
        />
      </div>

      <p id="compose-hint" className="text-xs text-muted-foreground text-center font-mono">
        Full keystroke telemetry is tracked · Click Finish to see your diagnostics
      </p>

      <div className="flex justify-center">
        <Button
          onClick={handleFinish}
          disabled={!started || text.length < 20}
          size="lg"
          className="gap-1.5 min-w-36"
        >
          <BarChart2 size={14} />
          Finish & Analyze
        </Button>
      </div>
    </div>
  );
}
