"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import { RotateCcw, Loader2, Volume2, VolumeX, Info, Timer, Clock, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTypingSession } from "@/hooks/use-typing-session";
import { SessionResultPanel } from "@/components/session/session-result-panel";
import type { SessionResult } from "@/lib/typing/keystroke-engine";
import type { TypingMode } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

interface TypingInterfaceProps {
  mode: string;
  topic?: string;
  language?: string;
}

type LoadState = "idle" | "loading" | "ready" | "error";

// Time preset options (in seconds). null = passage-completion (original behavior).
const TIME_PRESETS = [
  { label: "1 min",  seconds: 60 },
  { label: "3 min",  seconds: 180 },
  { label: "5 min",  seconds: 300 },
  { label: "Custom", seconds: null },
] as const;

// Sessions >= this many seconds use paged mode
const PAGED_THRESHOLD = 600; // 10 minutes

// How many chars ahead of end we prefetch the next page
// We watch "position >= passage.length - PREFETCH_CHARS_BEFORE_END"
const PREFETCH_CHARS_BEFORE_END = 200;

// ── Voice narration hook ──────────────────────────────────────
function useVoiceNarration(text: string, enabled: boolean) {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [supported] = useState(
    typeof window !== "undefined" && "speechSynthesis" in window
  );
  const [rate, setRate] = useState(0.85);
  const [speaking, setSpeaking] = useState(false);

  const speak = useCallback(() => {
    if (!supported || !text) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = rate;
    utt.onstart = () => setSpeaking(true);
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    utteranceRef.current = utt;
    window.speechSynthesis.speak(utt);
  }, [text, rate, supported]);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => {
    if (!enabled) stop();
  }, [enabled, stop]);

  return { supported, speaking, speak, stop, rate, setRate };
}

// ── Countdown display helper ──────────────────────────────────
function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ── Fetch a single corpus page ────────────────────────────────
async function fetchCorpusPage(
  typingMode: string,
  topic: string | undefined,
  language: string | undefined,
  durationSeconds: number | null
): Promise<{ text: string; offline?: boolean }> {
  if (typingMode === "topic" && topic) {
    const res = await fetch("/api/topic-corpus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic }),
    });
    if (!res.ok) throw new Error("Topic fetch failed");
    const data = await res.json() as { text: string; sources?: unknown[] };
    return { text: data.text };
  }

  const apiMode =
    typingMode === "topic" || typingMode === "interview" ||
    typingMode === "compose" || typingMode === "ghost"
      ? "casual"
      : typingMode;

  const res = await fetch("/api/generate-corpus", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: apiMode,
      language: language ?? "javascript",
      ...(durationSeconds !== null && { durationSeconds }),
    }),
  });
  if (!res.ok) throw new Error("Corpus fetch failed");
  const data = await res.json() as { text: string; source?: string };
  return { text: data.text, offline: data.source === "fallback" };
}

// ── Main component ─────────────────────────────────────────────
export function TypingInterface({ mode, topic, language }: TypingInterfaceProps) {
  // ── Pages state ─────────────────────────────────────────────
  const [pages, setPages] = useState<string[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [isPrefetching, setIsPrefetching] = useState(false);
  const prefetchedRef = useRef<Set<number>>(new Set()); // page indices we've already prefetched

  // ── Sources (topic mode) ─────────────────────────────────────
  const [sources, setSources] = useState<Array<{ title: string; url: string }>>([]);
  const [isOffline, setIsOffline] = useState(false);

  // ── Voice ────────────────────────────────────────────────────
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Time state ───────────────────────────────────────────────
  const [timeLimit, setTimeLimit] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [customMinutes, setCustomMinutes] = useState("2");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Accumulated stats across pages ──────────────────────────
  // We sum up charCount, duration, errors across all completed pages
  const accStatsRef = useRef({ totalChars: 0, totalMs: 0, totalErrors: 0, pageResults: [] as SessionResult[] });

  // ── Page transition flash ────────────────────────────────────
  const [pageFlash, setPageFlash] = useState<string | null>(null);

  const typingMode = (
    ["code", "academic", "casual", "syntax", "custom", "topic", "interview", "compose", "ghost"].includes(mode)
      ? mode
      : "code"
  ) as TypingMode;

  const isPagedMode = timeLimit !== null && timeLimit >= PAGED_THRESHOLD;

  // current passage is the current page text
  const passage = pages[pageIndex] ?? "";

  // ── Load first page ──────────────────────────────────────────
  const loadFirstPage = useCallback(async () => {
    setLoadState("loading");
    setPages([]);
    setPageIndex(0);
    prefetchedRef.current = new Set();
    accStatsRef.current = { totalChars: 0, totalMs: 0, totalErrors: 0, pageResults: [] };

    try {
      const { text, offline } = await fetchCorpusPage(typingMode, topic, language, timeLimit);
      setPages([text]);
      if (offline) setIsOffline(true);
      setLoadState("ready");
    } catch {
      setLoadState("error");
    }
  }, [typingMode, topic, language, timeLimit]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  // ── Typing session hook ──────────────────────────────────────
  // Passing `passage` means the hook auto-resets when passage changes (new page)
  const { status, position, wpm, accuracy, result, handleKeyPress, forceComplete, reset } =
    useTypingSession({
      passage,
      mode: typingMode,
      onComplete: async (res: SessionResult) => {
        // Page completed naturally (user typed to the end) — only happens in no-time-limit mode
        // In timed mode we use forceComplete; in paged mode we advance pages instead.
        if (!isPagedMode) {
          // Stop timer
          if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }

          // Save session
          fetch("/api/sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: typingMode,
              wpm: res.wpm,
              accuracy: res.accuracy,
              duration_ms: res.durationMs,
              char_count: res.charCount,
              keystroke_log: res.keystrokeLog,
              category_latency: res.categoryLatency,
              finger_latency: res.fingerLatency,
              topic,
            }),
          }).catch(() => {});
        }
      },
    });

  // ── Prefetch next page when approaching end ──────────────────
  useEffect(() => {
    if (!isPagedMode) return;
    if (status !== "active") return;
    if (!passage) return;
    const nextPage = pageIndex + 1;
    if (prefetchedRef.current.has(nextPage)) return;
    // Trigger when 200 chars from end
    if (position < passage.length - PREFETCH_CHARS_BEFORE_END) return;

    prefetchedRef.current.add(nextPage);
    setIsPrefetching(true);
    fetchCorpusPage(typingMode, topic, language, timeLimit)
      .then(({ text, offline }) => {
        setPages((prev) => {
          const next = [...prev];
          next[nextPage] = text;
          return next;
        });
        if (offline) setIsOffline(true);
      })
      .catch(() => {
        // Prefetch failed — will retry on advance
        prefetchedRef.current.delete(nextPage);
      })
      .finally(() => setIsPrefetching(false));
  }, [position, passage, pageIndex, isPagedMode, status, typingMode, topic, language, timeLimit]);

  // ── Auto-advance pages when user finishes current page ───────
  useEffect(() => {
    if (!isPagedMode) return;
    if (status !== "completed") return;
    if (timeLeft === 0) return; // timer ended — don't advance

    const nextIndex = pageIndex + 1;

    // Accumulate stats from this page
    if (result) {
      accStatsRef.current.pageResults.push(result);
      accStatsRef.current.totalChars += result.charCount;
      accStatsRef.current.totalMs += result.durationMs;
      accStatsRef.current.totalErrors += result.keystrokeLog.filter((k) => !k.correct).length;
    }

    // Show page flash
    setPageFlash(`Page ${nextIndex + 1}`);
    setTimeout(() => setPageFlash(null), 1200);

    // If next page not ready yet — fetch it now (fallback for prefetch miss)
    if (!pages[nextIndex]) {
      fetchCorpusPage(typingMode, topic, language, timeLimit)
        .then(({ text }) => {
          setPages((prev) => { const n = [...prev]; n[nextIndex] = text; return n; });
          setPageIndex(nextIndex);
        })
        .catch(() => {});
    } else {
      setPageIndex(nextIndex);
    }
    // Passage change automatically resets the session hook
  }, [status, isPagedMode, timeLeft]);

  // ── Start countdown when typing begins ──────────────────────
  const prevStatusRef = useRef(status);
  useEffect(() => {
    const wasIdle = prevStatusRef.current === "idle";
    prevStatusRef.current = status;

    if (wasIdle && status === "active" && timeLimit !== null) {
      setTimeLeft(timeLimit);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(timerRef.current!);
            timerRef.current = null;
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  }, [status, timeLimit]);

  // ── Force complete when timeLeft hits 0 ─────────────────────
  useEffect(() => {
    if (timeLeft === 0 && status === "active") {
      forceComplete();

      // Save aggregated session for paged mode
      if (isPagedMode) {
        const allResults = [...accStatsRef.current.pageResults];
        // Include partial current page stats from the hook result when it resolves
        // (forceComplete triggers onComplete in the hook which fires after this)
      }
    }
  }, [timeLeft, status, forceComplete, isPagedMode]);

  // ── Save paged session when it completes (time ran out) ──────
  const pagedSessionSavedRef = useRef(false);
  useEffect(() => {
    if (!isPagedMode) return;
    if (timeLeft !== 0) return;
    if (status !== "completed") return;
    if (pagedSessionSavedRef.current) return;
    pagedSessionSavedRef.current = true;

    const allResults = accStatsRef.current.pageResults;
    if (result) allResults.push(result);

    if (allResults.length === 0) return;

    const totalChars = allResults.reduce((s, r) => s + r.charCount, 0);
    const totalMs = allResults.reduce((s, r) => s + r.durationMs, 0);
    const avgWpm = allResults.reduce((s, r) => s + r.wpm, 0) / allResults.length;
    const avgAcc = allResults.reduce((s, r) => s + r.accuracy, 0) / allResults.length;

    fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: typingMode,
        wpm: Math.round(avgWpm),
        accuracy: Math.round(avgAcc * 10) / 10,
        duration_ms: totalMs,
        char_count: totalChars,
        keystroke_log: allResults.flatMap((r) => r.keystrokeLog),
        category_latency: allResults[allResults.length - 1]?.categoryLatency ?? {},
        finger_latency: allResults[allResults.length - 1]?.fingerLatency ?? {},
        topic,
      }),
    }).catch(() => {});
  }, [isPagedMode, timeLeft, status, result, typingMode, topic]);

  // ── Cleanup timer on unmount ─────────────────────────────────
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // ── Keyboard capture ────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status === "completed" && isPagedMode) return; // paged: let auto-advance handle it
      if (status === "completed") return;
      if (loadState !== "ready") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab") { e.preventDefault(); return; }
      if (e.key === "Escape") return;
      e.preventDefault();
      handleKeyPress(e.key === "Enter" ? "\n" : e.key);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, loadState, handleKeyPress, isPagedMode]);

  useEffect(() => {
    containerRef.current?.focus();
  }, [loadState, pageIndex]);

  // ── Voice ────────────────────────────────────────────────────
  const { supported: voiceSupported, speaking, speak, stop, rate, setRate } =
    useVoiceNarration(passage, voiceEnabled);

  // ── Passage rendering ────────────────────────────────────────
  const renderedChars = useMemo(() => {
    if (!passage) return null;
    return passage.split("").map((char, i) => {
      let state: "correct" | "error" | "cursor" | "pending" = "pending";
      if (i < position) {
        const log = result?.keystrokeLog[i];
        state = log?.correct === false ? "error" : "correct";
      } else if (i === position) {
        state = "cursor";
      }

      const isNewline = char === "\n";
      return (
        <span
          key={i}
          className={cn(
            "relative",
            state === "correct" && "char-correct",
            state === "error" && "char-error",
            state === "pending" && "char-pending",
            state === "cursor" && "char-cursor",
            isNewline && "block"
          )}
          aria-hidden
        >
          {isNewline ? "\n" : char === " " ? "\u00A0" : char}
        </span>
      );
    });
  }, [passage, position, result]);

  // ── Reset ────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setTimeLeft(null);
    setSources([]);
    setIsOffline(false);
    setPageFlash(null);
    pagedSessionSavedRef.current = false;
    loadFirstPage();
  }, [loadFirstPage]);

  // ── Time preset selection ─────────────────────────────────────
  const handlePresetSelect = useCallback((seconds: number | null) => {
    if (seconds === null) {
      setShowCustomInput(true);
      setTimeLimit(null);
    } else {
      setShowCustomInput(false);
      setTimeLimit(seconds);
    }
    setTimeLeft(null);
  }, []);

  const handleCustomConfirm = useCallback(() => {
    const mins = parseFloat(customMinutes);
    if (!isNaN(mins) && mins > 0 && mins <= 60) {
      setTimeLimit(Math.round(mins * 60));
      setShowCustomInput(false);
    }
  }, [customMinutes]);

  // ── Mode label ───────────────────────────────────────────────
  const MODE_LABELS: Partial<Record<TypingMode, string>> = {
    code: "Code",
    academic: "Academic",
    casual: "Casual",
    syntax: "Syntax",
    custom: "Custom",
    topic: "Topic Research",
    interview: "Interview Sim",
    compose: "Compose",
    ghost: "Ghost Race",
  };

  const timerColor =
    timeLeft !== null && timeLeft <= 10
      ? "text-destructive font-bold"
      : timeLeft !== null && timeLeft <= 30
      ? "text-[--warning-text]"
      : "text-foreground";

  // ── Completed state (non-paged, or paged+timer=0) ────────────
  const showResult =
    status === "completed" && result &&
    (!isPagedMode || timeLeft === 0);

  if (showResult && result) {
    return (
      <div className="container-main py-12">
        <SessionResultPanel
          result={result}
          mode={typingMode}
          onRetry={handleReset}
        />
      </div>
    );
  }

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-6">

      {/* ── Time mode selector (shown when idle) ─────────────── */}
      {status === "idle" && loadState === "ready" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Timer size={13} className="text-muted-foreground" />
            <span className="eyebrow">Time Limit</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => { setTimeLimit(null); setTimeLeft(null); setShowCustomInput(false); }}
              className={cn(
                "px-3 py-1.5 rounded border text-xs font-mono transition-colors",
                timeLimit === null && !showCustomInput
                  ? "bg-foreground text-background border-foreground"
                  : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
              )}
            >
              No limit
            </button>

            {TIME_PRESETS.map((preset) => {
              const isActive = preset.seconds !== null
                ? timeLimit === preset.seconds && !showCustomInput
                : showCustomInput;
              return (
                <button
                  key={preset.label}
                  onClick={() => handlePresetSelect(preset.seconds)}
                  className={cn(
                    "px-3 py-1.5 rounded border text-xs font-mono transition-colors",
                    isActive
                      ? "bg-foreground text-background border-foreground"
                      : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/40"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}

            {showCustomInput && (
              <div className="flex items-center gap-1.5 animate-fade-up">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleCustomConfirm(); }}
                  className="w-16 px-2 py-1.5 rounded border border-border bg-background text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="min"
                  autoFocus
                />
                <span className="text-xs text-muted-foreground font-mono">min</span>
                <button
                  onClick={handleCustomConfirm}
                  className="px-2.5 py-1.5 rounded border border-border text-xs font-mono hover:bg-accent transition-colors"
                >
                  Set
                </button>
              </div>
            )}
          </div>

          {timeLimit !== null && (
            <p className="text-xs text-muted-foreground font-mono">
              <Clock size={11} className="inline mr-1 opacity-60" />
              Timer starts on your first keystroke · Session ends when time runs out
              {isPagedMode && (
                <span className="ml-2 text-[--warning-text]">· Long session — content loads page by page</span>
              )}
            </p>
          )}
        </div>
      )}

      {/* ── Header row ───────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Badge variant="square" className="text-xs">
            {MODE_LABELS[typingMode] ?? mode}
          </Badge>
          {topic && (
            <span className="text-xs text-muted-foreground font-mono truncate max-w-48">
              {topic}
            </span>
          )}
          {/* Time limit badge (idle) */}
          {timeLimit !== null && status === "idle" && (
            <span className="text-xs font-mono text-muted-foreground border border-border rounded px-2 py-0.5">
              {formatTime(timeLimit)}
            </span>
          )}
          {/* Page indicator (paged mode, active) */}
          {isPagedMode && status === "active" && pages.length > 0 && (
            <span className="flex items-center gap-1 text-xs font-mono text-muted-foreground border border-border rounded px-2 py-0.5">
              Page {pageIndex + 1}
              {isPrefetching && (
                <Loader2 size={10} className="animate-spin ml-1" aria-label="Loading next page" />
              )}
            </span>
          )}
        </div>

        {/* Real-time stats + countdown */}
        {status === "active" && (
          <div className="flex items-center gap-6">
            {timeLeft !== null && (
              <div className="text-center">
                <div className={cn("font-mono font-semibold text-lg tabular-nums", timerColor)}>
                  {formatTime(timeLeft)}
                </div>
                <div className="eyebrow">TIME</div>
              </div>
            )}
            <div className="text-center">
              <div className="font-mono font-semibold text-lg tabular-nums">{wpm}</div>
              <div className="eyebrow">WPM</div>
            </div>
            <div className="text-center">
              <div className="font-mono font-semibold text-lg tabular-nums">{accuracy}%</div>
              <div className="eyebrow">ACC</div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {typingMode === "topic" && voiceSupported && (
            <button
              onClick={() => {
                setVoiceEnabled((v) => !v);
                if (!voiceEnabled) speak(); else stop();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              aria-label={voiceEnabled ? "Disable voice narration" : "Enable voice narration"}
              title="Read aloud (Web Speech API)"
            >
              {voiceEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
              {voiceEnabled ? "Narrating" : "Read aloud"}
            </button>
          )}

          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="New passage"
          >
            <RotateCcw size={12} aria-hidden />
            New
          </button>
        </div>
      </div>

      {/* Offline callout */}
      {isOffline && (
        <div className="callout callout-info text-sm flex items-start gap-2">
          <Info size={14} className="shrink-0 mt-0.5" aria-hidden />
          <span>
            Practicing offline — AI-generated content will resume when you&apos;re back online.
          </span>
        </div>
      )}

      {/* Page transition flash */}
      {pageFlash && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="flex items-center gap-2 bg-foreground text-background px-6 py-3 rounded-lg font-mono text-lg font-semibold shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <ChevronRight size={18} />
            {pageFlash}
          </div>
        </div>
      )}

      {/* Typing surface */}
      <div
        ref={containerRef}
        tabIndex={0}
        role="textbox"
        aria-label="Typing area"
        aria-multiline
        aria-readonly={status === "completed"}
        aria-describedby="typing-instructions"
        className={cn(
          "typing-surface p-6 min-h-48 rounded",
          "focus:outline-none focus:ring-2 focus:ring-ring/30",
          "cursor-text select-none overflow-hidden",
          "relative"
        )}
        onFocus={() => inputRef.current?.focus()}
      >
        {loadState === "loading" && (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 size={14} className="animate-spin" aria-hidden />
            Generating passage...
          </div>
        )}

        {loadState === "error" && (
          <div className="text-sm text-destructive">
            Failed to load passage.{" "}
            <button
              onClick={loadFirstPage}
              className="underline hover:no-underline"
            >
              Try again
            </button>
          </div>
        )}

        {loadState === "ready" && passage && (
          <div
            className="whitespace-pre-wrap leading-[1.75] tracking-wide break-words max-w-full"
            aria-live="off"
          >
            {renderedChars}
          </div>
        )}

        {/* Hidden input to keep keyboard open on mobile */}
        <input
          ref={inputRef}
          className="sr-only"
          aria-hidden="true"
          readOnly
          tabIndex={-1}
        />
      </div>

      <p id="typing-instructions" className="sr-only">
        Start typing the passage above. The text will highlight as you type. Press Backspace to correct errors.
      </p>

      {/* Status hint */}
      {loadState === "ready" && status === "idle" && (
        <p className="text-xs text-muted-foreground text-center font-mono">
          {timeLimit !== null
            ? `${formatTime(timeLimit)} · Start typing to begin the countdown · Backspace to correct`
            : "Start typing to begin · Backspace to correct · Tab ignored"}
        </p>
      )}

      {/* Voice rate control */}
      {typingMode === "topic" && voiceEnabled && voiceSupported && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="font-mono">Speed</span>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-32 accent-foreground"
            aria-label="Narration speed"
          />
          <span className="font-mono tabular-nums">{rate.toFixed(2)}x</span>
        </div>
      )}

      {/* Topic sources */}
      {typingMode === "topic" && sources.length > 0 && (
        <div className="border-t border-border pt-4">
          <p className="eyebrow mb-3">Sources</p>
          <ul className="flex flex-col gap-1.5">
            {sources.map((src, i) => (
              <li key={i} className="text-xs">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                >
                  {src.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
