"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Crown, RefreshCw, ChevronRight, AlertTriangle } from "lucide-react";
import type { ChapterDef } from "@/lib/curriculum/chapters";
import type { CurriculumDifficulty } from "@/lib/supabase/types";

interface AttemptRecord {
  difficulty:            string;
  wpm:                   number;
  accuracy:              number;
  keyboard_fallback_used: boolean;
  attempted_at:          string;
  cleared:               boolean;
}

interface Props {
  chapterDef:  ChapterDef;
  isBoss:      boolean;
  wpmGate:     number | null;
  myAttempts:  AttemptRecord[];
}

type PracticeState = "selecting" | "loading" | "practicing" | "result" | "error";

export function ChapterPractice({ chapterDef, isBoss, wpmGate, myAttempts }: Props) {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<CurriculumDifficulty>(isBoss ? "boss" : "medium");
  const [state, setState]           = useState<PracticeState>("selecting");
  const [content, setContent]       = useState<string>("");
  const [typed, setTyped]           = useState<string>("");       // what user has typed so far
  const [startTime, setStartTime]   = useState<number>(0);
  const [result, setResult]         = useState<{
    wpm: number; accuracy: number; cleared: boolean;
    unlocked_next: boolean; next_chapter: number | null; remediation_needed: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg]     = useState<string>("");

  // Keyboard fallback tracking
  const [keyboardShown, setKeyboardShown] = useState(chapterDef.keyboard_visible_default);
  const [keyboardUsed, setKeyboardUsed]   = useState(false);

  // Hidden input ref — captures keyboard events without browser interference
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Focus hidden input whenever practicing ────────────────────────────
  useEffect(() => {
    if (state === "practicing") {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [state]);

  // ── Global keydown handler ────────────────────────────────────────────
  useEffect(() => {
    if (state !== "practicing") return;

    const onKeyDown = (e: KeyboardEvent) => {
      // Ignore modifier-only keys
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length > 1 && e.key !== "Backspace" && e.key !== "Enter") return;

      e.preventDefault();

      setTyped(prev => {
        if (e.key === "Backspace") {
          return prev.slice(0, -1);
        }

        const ch = e.key === "Enter" ? "\n" : e.key;
        const next = prev + ch;

        // Finished when we've matched every character
        if (next.length >= content.length) {
          // Schedule finishSession outside state updater
          setTimeout(() => finishSession(next), 0);
          return next;
        }
        return next;
      });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, content]);

  const loadContent = useCallback(async () => {
    setState("loading");
    setTyped("");
    try {
      const res = await fetch(
        `/api/curriculum/content?chapter=${chapterDef.chapter}&difficulty=${difficulty}`
      );
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as { content_text: string };
      setContent(data.content_text);
      setState("practicing");
      setStartTime(Date.now());
      setKeyboardUsed(false);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load content");
      setState("error");
    }
  }, [chapterDef.chapter, difficulty]);

  const finishSession = async (finalTyped: string) => {
    const duration_ms = Date.now() - startTime;
    const minutes     = duration_ms / 60000;

    // Only count characters the user actually typed up to content length
    const len     = Math.min(finalTyped.length, content.length);
    const charCount = len; // characters typed (capped at passage length)

    // WPM: words = chars typed / 5
    const wpm = Math.round((charCount / 5) / Math.max(minutes, 0.01));

    // Accuracy: compare each typed char vs expected
    let correct = 0;
    for (let i = 0; i < len; i++) {
      if (finalTyped[i] === content[i]) correct++;
    }
    const accuracy = Math.round((correct / Math.max(content.length, 1)) * 100);

    setState("loading");

    try {
      const res = await fetch("/api/curriculum/attempt", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapter:               chapterDef.chapter,
          difficulty,
          wpm,
          accuracy,
          keyboard_fallback_used: keyboardUsed,
          duration_ms,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({})) as { error?: string };
        setErrorMsg(errData.error ?? `Server error ${res.status}`);
        setState("error");
        return;
      }

      const data = await res.json() as {
        cleared: boolean;
        unlocked_next: boolean;
        next_chapter: number | null;
        graduated: boolean;
        remediation_needed: boolean;
        remediation_chapter: number | null;
      };

      setResult({
        wpm,
        accuracy,
        cleared:            data.cleared,
        unlocked_next:      data.unlocked_next,
        next_chapter:       data.next_chapter,
        remediation_needed: data.remediation_needed,
      });
      setState("result");

      if (data.graduated) {
        router.refresh();
      }
    } catch {
      setErrorMsg("Failed to save attempt");
      setState("error");
    }
  };

  // ── Render passage with per-character colouring ─────────────────────
  const renderContent = () => {
    return content.split("").map((char, i) => {
      let cls = "text-muted-foreground/40"; // not yet typed
      if (i < typed.length) {
        cls = typed[i] === char ? "text-foreground" : "text-red-500 bg-red-500/10";
      }
      if (i === typed.length) {
        cls = "border-b-2 border-primary text-foreground animate-pulse"; // cursor
      }
      return (
        <span key={i} className={cls}>
          {char === "\n" ? <><br /></> : char}
        </span>
      );
    });
  };

  // ── Difficulty selector ──────────────────────────────────────────────
  if (state === "selecting") {
    const bestAttempt = myAttempts.filter(a => a.cleared).sort((a, b) => b.wpm - a.wpm)[0];

    return (
      <div className="space-y-6">
        {/* Previous attempts */}
        {myAttempts.length > 0 && (
          <div className="rounded-xl border border-border/40 bg-card/50 p-4">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-3">
              Your attempts
            </p>
            <div className="space-y-1.5">
              {myAttempts.slice(-5).map((a, i) => (
                <div key={i} className="flex items-center justify-between text-xs font-mono">
                  <span className={cn("capitalize", a.cleared ? "text-primary" : "text-muted-foreground")}>
                    {a.difficulty} {a.cleared ? "✓" : "·"}
                  </span>
                  <span>{a.wpm} WPM · {a.accuracy}%</span>
                  <span className="text-muted-foreground/60">
                    {new Date(a.attempted_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
            {bestAttempt && (
              <p className="text-[10px] text-primary/70 font-mono mt-2">
                Best cleared: {bestAttempt.wpm} WPM @ {bestAttempt.accuracy}%
              </p>
            )}
          </div>
        )}

        {/* Difficulty selector (boss only has one mode) */}
        {!isBoss && (
          <div>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-3">
              Select difficulty
            </p>
            <div className="flex gap-2">
              {(["easy", "medium", "hard"] as const).map(d => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={cn(
                    "flex-1 py-2 px-3 rounded-lg border text-sm font-mono capitalize transition",
                    difficulty === d
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/40 text-muted-foreground hover:border-border"
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}

        <Button onClick={loadContent} className="w-full gap-2" size="lg">
          {isBoss && <Crown size={16} />}
          {isBoss ? "Attempt Boss Chapter" : `Start ${difficulty} practice`}
          <ChevronRight size={14} />
        </Button>
      </div>
    );
  }

  // ── Loading ──────────────────────────────────────────────────────────
  if (state === "loading") {
    return (
      <div className="text-center py-16 text-muted-foreground font-mono text-sm animate-pulse">
        Loading content…
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────
  if (state === "error") {
    return (
      <div className="text-center py-12">
        <AlertTriangle size={24} className="text-orange-400 mx-auto mb-3" />
        <p className="text-sm text-muted-foreground mb-4">{errorMsg}</p>
        <Button onClick={() => setState("selecting")} variant="outline">Try again</Button>
      </div>
    );
  }

  // ── Result ───────────────────────────────────────────────────────────
  if (state === "result" && result) {
    return (
      <div className="space-y-6 text-center">
        <div>
          <p className="text-5xl font-bold font-mono tabular-nums text-primary">{result.wpm}</p>
          <p className="text-sm text-muted-foreground font-mono mt-1">WPM</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-border/40 bg-card/50 p-4">
            <p className="text-2xl font-bold font-mono">{result.accuracy}%</p>
            <p className="text-xs text-muted-foreground font-mono">accuracy</p>
          </div>
          <div className={cn("rounded-xl border p-4", result.cleared ? "border-primary/40 bg-primary/5" : "border-border/40 bg-card/50")}>
            <p className={cn("text-xl font-bold", result.cleared ? "text-primary" : "text-muted-foreground")}>
              {result.cleared ? "Cleared ✓" : "Not cleared"}
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              {result.cleared
                ? result.unlocked_next ? "Next chapter unlocked!" : "Progress recorded"
                : `Need ${difficulty === "boss" ? "95" : difficulty === "hard" ? "95" : difficulty === "medium" ? "92" : "90"}% accuracy`}
            </p>
          </div>
        </div>

        {result.remediation_needed && (
          <div className="rounded-xl border p-4 text-left" style={{ borderColor: "var(--tip-border)", background: "var(--tip-bg)", color: "var(--tip-text)" }}>
            <p className="text-sm font-semibold mb-1">💡 Practice drill recommended</p>
            <p className="text-xs opacity-80">
              You&apos;ve attempted this boss chapter a few times. A targeted drill has been prepared
              to strengthen the specific characters giving you trouble. Complete it, then retry.
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <Button onClick={loadContent} variant="outline" className="flex-1 gap-2">
            <RefreshCw size={14} /> Retry
          </Button>
          {result.next_chapter ? (
            <Button onClick={() => router.push(`/path/${result.next_chapter}`)} className="flex-1 gap-2">
              Chapter {result.next_chapter} <ChevronRight size={14} />
            </Button>
          ) : (
            <Button onClick={() => router.push("/path")} variant="outline" className="flex-1">
              Back to The Path
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ── Practicing ───────────────────────────────────────────────────────
  const progress = content.length > 0 ? Math.min(100, (typed.length / content.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Hidden input to capture keystrokes without browser interference */}
      <input
        ref={inputRef}
        className="sr-only"
        aria-hidden="true"
        readOnly
        tabIndex={-1}
      />

      {/* Header label */}
      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
        <span className="uppercase tracking-widest">Unit {chapterDef.unit} · Chapter {chapterDef.chapter} of 100</span>
        <span className="capitalize">{difficulty}</span>
      </div>

      {/* Keyboard toggle for Unit 3+ */}
      {!chapterDef.keyboard_visible_default && chapterDef.unit >= 3 && (
        <div className="flex justify-end">
          <button
            onClick={() => { setKeyboardShown(p => !p); if (!keyboardShown) setKeyboardUsed(true); }}
            className="text-xs font-mono text-muted-foreground hover:text-foreground transition"
          >
            {keyboardShown ? "Hide keyboard" : "Show keyboard"}{keyboardShown ? " (logging use)" : ""}
          </button>
        </div>
      )}

      {/* Passage display — click to re-focus */}
      <div
        className="rounded-xl border border-border/40 bg-card/30 p-5 font-mono text-sm leading-relaxed min-h-[120px] cursor-text"
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        {renderContent()}
      </div>

      {/* Click-to-type hint */}
      <p className="text-[11px] text-muted-foreground/50 font-mono text-center">
        Just start typing — no need to click the text area
      </p>

      {/* Progress bar */}
      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      <button
        onClick={() => setState("selecting")}
        className="text-xs text-muted-foreground hover:text-foreground font-mono transition"
      >
        ← Abandon attempt
      </button>
    </div>
  );
}
