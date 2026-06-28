"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RefreshCw, ChevronRight, AlertTriangle, ArrowLeft } from "lucide-react";
import type { SubChapterDef } from "@/lib/curriculum/sub-chapters";

const LESSON_TYPE_COLOR: Record<string, string> = {
  intro:      "text-blue-500",
  pairs:      "text-indigo-500",
  words:      "text-violet-500",
  rhythm:     "text-purple-500",
  speed:      "text-orange-500",
  accuracy:   "text-red-500",
  assessment: "text-amber-500",
};

const ACCURACY_GATE_LABELS: Record<string, number> = {
  intro:      80,
  pairs:      82,
  words:      85,
  rhythm:     85,
  speed:      82,
  accuracy:   88,
  assessment: 90,
};

interface SubChapterPracticeProps {
  subDef: SubChapterDef;
  chapterTitle: string;
}

type PracticeState = "loading" | "practicing" | "result" | "error";

export function SubChapterPractice({ subDef, chapterTitle }: SubChapterPracticeProps) {
  const router = useRouter();
  const [state, setState]       = useState<PracticeState>("loading");
  const [content, setContent]   = useState<string>("");
  const [typed, setTyped]       = useState<string>("");
  const [startTime, setStartTime] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [result, setResult]     = useState<{
    wpm: number;
    accuracy: number;
    cleared: boolean;
    accuracy_gate: number;
    unlock_next_sub: number | null;
    chapter_completed: boolean;
    next_chapter: number | null;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const gate = ACCURACY_GATE_LABELS[subDef.lesson_type] ?? 85;

  // ── Load content ─────────────────────────────────────────────────────────
  const loadContent = useCallback(async () => {
    setState("loading");
    setTyped("");
    try {
      const res = await fetch(
        `/api/curriculum/sub-content?chapter=${subDef.chapter}&sub=${subDef.sub}`
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(err.error ?? `Error ${res.status}`);
      }
      const data = await res.json() as { content_text: string };
      setContent(data.content_text);
      setState("practicing");
      setStartTime(Date.now());
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load content");
      setState("error");
    }
  }, [subDef.chapter, subDef.sub]);

  useEffect(() => { loadContent(); }, [loadContent]);

  // ── Focus hidden input when practicing ───────────────────────────────────
  useEffect(() => {
    if (state === "practicing") {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [state]);

  // ── Keydown handler ───────────────────────────────────────────────────────
  useEffect(() => {
    if (state !== "practicing") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length > 1 && e.key !== "Backspace" && e.key !== "Enter") return;
      e.preventDefault();

      setTyped(prev => {
        if (e.key === "Backspace") return prev.slice(0, -1);
        const ch = e.key === "Enter" ? "\n" : e.key;
        const next = prev + ch;
        if (next.length >= content.length) {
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

  const finishSession = async (finalTyped: string) => {
    const duration_ms = Date.now() - startTime;
    const minutes     = duration_ms / 60000;
    const len         = Math.min(finalTyped.length, content.length);
    const wpm         = Math.round((len / 5) / Math.max(minutes, 0.01));

    let correct = 0;
    for (let i = 0; i < len; i++) {
      if (finalTyped[i] === content[i]) correct++;
    }
    const accuracy = Math.round((correct / Math.max(content.length, 1)) * 100);

    setState("loading");

    try {
      const res = await fetch("/api/curriculum/sub-attempt", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapter:     subDef.chapter,
          sub:         subDef.sub,
          wpm,
          accuracy,
          duration_ms,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: string };
        setErrorMsg(err.error ?? `Server error ${res.status}`);
        setState("error");
        return;
      }

      const data = await res.json() as {
        cleared: boolean;
        accuracy_gate: number;
        unlock_next_sub: number | null;
        chapter_completed: boolean;
        next_chapter: number | null;
      };

      setResult({ wpm, accuracy, cleared: data.cleared, accuracy_gate: data.accuracy_gate, unlock_next_sub: data.unlock_next_sub, chapter_completed: data.chapter_completed, next_chapter: data.next_chapter });
      setState("result");

      if (data.chapter_completed) {
        router.refresh();
      }
    } catch {
      setErrorMsg("Failed to save attempt");
      setState("error");
    }
  };

  // ── Character renderer ────────────────────────────────────────────────────
  const renderContent = () => {
    return content.split("").map((char, i) => {
      let cls = "text-muted-foreground/40";
      if (i < typed.length) {
        cls = typed[i] === char ? "text-foreground" : "text-red-500 bg-red-500/10";
      }
      if (i === typed.length) {
        cls = "border-b-2 border-primary text-foreground animate-pulse";
      }
      return (
        <span key={i} className={cls}>
          {char === "\n" ? <><br /></> : char}
        </span>
      );
    });
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (state === "loading") {
    return (
      <div className="text-center py-16 text-muted-foreground font-mono text-sm animate-pulse">
        {result ? "Saving…" : "Loading lesson…"}
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (state === "error") {
    return (
      <div className="text-center py-12">
        <AlertTriangle size={24} className="text-orange-400 mx-auto mb-3" />
        <p className="text-sm text-muted-foreground mb-4">{errorMsg}</p>
        <Button onClick={loadContent} variant="outline">Try again</Button>
      </div>
    );
  }

  // ── Result ────────────────────────────────────────────────────────────────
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
          <div className={cn(
            "rounded-xl border p-4",
            result.cleared ? "border-primary/40 bg-primary/5" : "border-border/40 bg-card/50"
          )}>
            <p className={cn("text-xl font-bold", result.cleared ? "text-primary" : "text-muted-foreground")}>
              {result.cleared ? "Passed ✓" : "Not cleared"}
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              {result.cleared
                ? result.chapter_completed
                  ? "Chapter complete! 🎉"
                  : result.unlock_next_sub
                  ? `Lesson ${result.unlock_next_sub} unlocked!`
                  : "Progress saved"
                : `Need ${result.accuracy_gate}% accuracy`}
            </p>
          </div>
        </div>

        {result.chapter_completed && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-center">
            <p className="text-sm font-semibold text-primary mb-1">🎉 Chapter Complete!</p>
            <p className="text-xs text-muted-foreground">
              You&apos;ve finished all 10 lessons.
              {result.next_chapter ? ` Chapter ${result.next_chapter} is now unlocked.` : ""}
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <Button onClick={loadContent} variant="outline" className="flex-1 gap-2">
            <RefreshCw size={14} /> Retry
          </Button>
          {result.cleared && !result.chapter_completed && result.unlock_next_sub ? (
            <Button
              onClick={() => router.push(`/path/${subDef.chapter}/${result.unlock_next_sub}`)}
              className="flex-1 gap-2"
            >
              Lesson {result.unlock_next_sub} <ChevronRight size={14} />
            </Button>
          ) : result.chapter_completed && result.next_chapter ? (
            <Button
              onClick={() => router.push(`/path/${result.next_chapter}`)}
              className="flex-1 gap-2"
            >
              Chapter {result.next_chapter} <ChevronRight size={14} />
            </Button>
          ) : (
            <Button
              onClick={() => router.push(`/path/${subDef.chapter}`)}
              variant="outline"
              className="flex-1"
            >
              Back to Chapter
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ── Practicing ────────────────────────────────────────────────────────────
  const progress = content.length > 0
    ? Math.min(100, (typed.length / content.length) * 100)
    : 0;

  return (
    <div className="space-y-4">
      {/* Hidden input for keystroke capture */}
      <input ref={inputRef} className="sr-only" aria-hidden="true" readOnly tabIndex={-1} />

      {/* Lesson meta */}
      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
        <span className="uppercase tracking-widest">
          Ch {subDef.chapter} · Lesson {subDef.sub} of 10
        </span>
        <span className={cn("capitalize", LESSON_TYPE_COLOR[subDef.lesson_type])}>
          {subDef.lesson_type}
        </span>
      </div>

      {/* Gate hint */}
      <p className="text-[11px] text-muted-foreground/60 font-mono">
        Need {gate}% accuracy to pass this lesson
      </p>

      {/* Passage display */}
      <div
        className="rounded-xl border border-border/40 bg-card/30 p-5 font-mono text-sm leading-relaxed min-h-[100px] cursor-text"
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        {renderContent()}
      </div>

      <p className="text-[11px] text-muted-foreground/50 font-mono text-center">
        Just start typing — no click needed
      </p>

      {/* Progress bar */}
      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      <button
        onClick={() => router.push(`/path/${subDef.chapter}`)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-mono transition"
      >
        <ArrowLeft size={12} /> Back to chapter
      </button>
    </div>
  );
}
