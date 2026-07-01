"use client";

import React, { useState, useCallback, useMemo } from "react";
import {
  LESSONS,
  isLessonUnlocked,
  DIFFICULTY_COLORS,
  type Lesson,
  type CompletedLesson,
} from "@/lib/lessons";
import { cn } from "@/lib/utils";
import {
  Lock,
  CheckCircle2,
  ChevronRight,
  Loader2,
  BookOpen,
  Trophy,
  Target,
  Zap,
  X,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface LessonsClientProps {
  initialCompleted: CompletedLesson[];
}

// ── Practice Modal ─────────────────────────────────────────────
interface PracticeModalProps {
  lesson: Lesson;
  onClose: () => void;
  onComplete: (wpm: number, accuracy: number) => void;
}

function PracticeModal({ lesson, onClose, onComplete }: PracticeModalProps) {
  const [loadingText, setLoadingText] = useState(true);
  const [passage, setPassage]         = useState("");
  const [typed, setTyped]             = useState("");
  const [started, setStarted]         = useState(false);
  const [startTime, setStartTime]     = useState<number>(0);
  const [finished, setFinished]       = useState(false);
  const [result, setResult]           = useState({ wpm: 0, accuracy: 0 });
  const [saving, setSaving]           = useState(false);
  const textareaRef                   = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/lesson-corpus", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessonId: lesson.id }),
        });
        const data = await res.json() as { text: string };
        setPassage(data.text);
      } catch {
        setPassage("Practice typing this passage carefully and accurately.");
      } finally {
        setLoadingText(false);
      }
    })();
  }, [lesson.id]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      e.preventDefault();
      const key = e.key;

      if (!started && key.length === 1) {
        setStarted(true);
        setStartTime(Date.now());
      }

      if (key === "Backspace") {
        setTyped((prev) => prev.slice(0, -1));
        return;
      }
      if (key.length !== 1) return;

      const newTyped = typed + key;
      setTyped(newTyped);

      if (newTyped.length >= passage.length) {
        const elapsed = (Date.now() - startTime) / 1000 / 60;
        const words = passage.trim().split(/\s+/).length;
        const wpm = elapsed > 0 ? Math.round(words / elapsed) : 0;
        let correct = 0;
        for (let i = 0; i < passage.length; i++) {
          if (newTyped[i] === passage[i]) correct++;
        }
        const acc = Math.round((correct / passage.length) * 100);
        setResult({ wpm, accuracy: acc });
        setFinished(true);
      }
    },
    [typed, passage, started, startTime]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch("/api/lessons/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          wpm: result.wpm,
          accuracy: result.accuracy,
        }),
      });
    } catch {
      /* ignore */
    } finally {
      setSaving(false);
      onComplete(result.wpm, result.accuracy);
    }
  };

  const handleRetry = () => {
    setTyped("");
    setStarted(false);
    setFinished(false);
    setLoadingText(true);
    fetch("/api/lesson-corpus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: lesson.id }),
    })
      .then((r) => r.json())
      .then((d: { text: string }) => {
        setPassage(d.text);
        setLoadingText(false);
      })
      .catch(() => setLoadingText(false));
  };

  const renderPassage = () =>
    passage.split("").map((char, i) => {
      const t = typed[i];
      let cls = "text-muted-foreground/50";
      if (t !== undefined) {
        cls = t === char ? "text-foreground" : "text-red-400 underline decoration-red-400/60";
      }
      const isCursor = i === typed.length && !finished;
      return (
        <span key={i} className={cn(cls, isCursor && "border-b-2 border-foreground animate-pulse")}>
          {char === "\n" ? "↵\n" : char}
        </span>
      );
    });

  const passed = result.accuracy >= lesson.passMark;
  const progress = passage.length > 0 ? Math.min((typed.length / passage.length) * 100, 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden">

        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="text-xl">{lesson.icon}</span>
            <div>
              <h2 className="font-sans font-semibold text-sm">{lesson.title}</h2>
              <p className="text-[11px] text-muted-foreground font-mono">{lesson.subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {loadingText ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 size={20} className="animate-spin text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-mono">Generating passage…</span>
            </div>
          ) : finished ? (
            // ── Result screen ──
            <div className="flex flex-col items-center gap-6 py-4">
              <div
                className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center text-2xl border-2",
                  passed
                    ? "border-emerald-500/50 bg-emerald-950/30"
                    : "border-yellow-500/50 bg-yellow-950/30"
                )}
              >
                {passed ? "✓" : "↻"}
              </div>

              <div className="flex gap-10">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="font-mono font-bold text-4xl tabular-nums">{result.wpm}</span>
                  <span className="text-[11px] text-muted-foreground font-mono uppercase tracking-widest">WPM</span>
                </div>
                <div className="w-px bg-border" />
                <div className="flex flex-col items-center gap-0.5">
                  <span
                    className={cn(
                      "font-mono font-bold text-4xl tabular-nums",
                      passed ? "text-emerald-400" : "text-yellow-400"
                    )}
                  >
                    {result.accuracy}%
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono uppercase tracking-widest">Accuracy</span>
                </div>
              </div>

              <p className={cn("text-sm font-sans", passed ? "text-emerald-400" : "text-yellow-400")}>
                {passed
                  ? "Lesson passed — great work."
                  : `Need ${lesson.passMark}% accuracy to pass. Try again!`}
              </p>

              <div className="flex gap-3">
                <Button variant="outline" size="sm" onClick={onClose} className="gap-1.5">
                  <ChevronRight size={12} className="rotate-180" />
                  Back to lessons
                </Button>
                {passed ? (
                  <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                    Save &amp; Continue
                  </Button>
                ) : (
                  <Button size="sm" onClick={handleRetry} className="gap-1.5">
                    <RotateCcw size={12} />
                    Try again
                  </Button>
                )}
              </div>
            </div>
          ) : (
            // ── Typing screen ──
            <div className="flex flex-col gap-4">
              {/* Progress bar */}
              <div className="h-0.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-foreground rounded-full transition-all duration-100"
                  style={{ width: `${progress}%` }}
                />
              </div>

              {!started && (
                <p className="text-[11px] text-muted-foreground text-center font-mono">
                  Start typing to begin · Backspace to correct
                </p>
              )}

              {/* Passage display — always dark surface like the typing test */}
              <div
                className="code-block font-mono text-sm leading-loose whitespace-pre-wrap break-words cursor-text select-none"
                style={{ minHeight: 120 }}
                onClick={() => textareaRef.current?.focus()}
              >
                {renderPassage()}
              </div>

              <textarea
                ref={textareaRef}
                className="opacity-0 absolute -z-10 w-0 h-0"
                value={typed}
                onKeyDown={handleKeyDown}
                onChange={() => {/* handled by keydown */}}
                autoFocus
              />

              <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                <span>{typed.length} / {passage.length} chars</span>
                {started && <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />typing…</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Lesson Card ────────────────────────────────────────────────
function LessonCard({
  lesson,
  completed,
  unlocked,
  onStart,
}: {
  lesson: Lesson;
  completed?: CompletedLesson;
  unlocked: boolean;
  onStart: () => void;
}) {
  const diff   = DIFFICULTY_COLORS[lesson.difficulty];
  const passed = completed && completed.accuracy >= lesson.passMark;
  const tried  = completed && !passed;

  return (
    <div
      className={cn(
        "group relative border rounded bg-card p-5 flex items-center gap-5 transition-all duration-200",
        unlocked
          ? "hover:border-border/80 cursor-pointer hover:bg-accent/20"
          : "opacity-40 cursor-not-allowed",
        passed && "border-emerald-500/20 bg-emerald-950/5"
      )}
      onClick={unlocked ? onStart : undefined}
    >
      {/* Lesson number + icon */}
      <div className="shrink-0 flex flex-col items-center gap-1 w-10">
        <span className="text-2xl leading-none">{lesson.icon}</span>
        <span className="text-[9px] text-muted-foreground font-mono tabular-nums">#{lesson.order}</span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-sans font-semibold text-sm">{lesson.title}</span>
          <span className={cn("text-[10px] font-mono px-1.5 py-px rounded border", diff.text, diff.border, diff.bg)}>
            {lesson.difficulty}
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed mb-2">{lesson.description}</p>
        <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-mono">
          <span>~{lesson.estimatedMinutes}m</span>
          {lesson.targetKeys.length > 0 && (
            <span className="truncate max-w-[180px]">
              {lesson.targetKeys.slice(0, 10).join(" ")}
              {lesson.targetKeys.length > 10 && "…"}
            </span>
          )}
          <span>Pass: {lesson.passMark}%</span>
        </div>
      </div>

      {/* Status */}
      <div className="shrink-0 flex flex-col items-end gap-1.5 min-w-[60px]">
        {!unlocked ? (
          <Lock size={13} className="text-muted-foreground" />
        ) : passed ? (
          <>
            <CheckCircle2 size={14} className="text-emerald-400" />
            <span className="text-[10px] font-mono text-muted-foreground tabular-nums">{completed!.wpm} WPM</span>
            <span className="text-[10px] font-mono text-emerald-400">{completed!.accuracy}%</span>
          </>
        ) : tried ? (
          <>
            <span className="text-[10px] font-mono text-yellow-400">Retry</span>
            <ChevronRight size={13} className="text-muted-foreground" />
          </>
        ) : (
          <ChevronRight size={13} className="text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
        )}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────
export function LessonsClient({ initialCompleted }: LessonsClientProps) {
  const [completed, setCompleted]   = useState<CompletedLesson[]>(initialCompleted);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);

  const stats = useMemo(() => {
    const total   = LESSONS.length;
    const done    = completed.filter((c) => {
      const l = LESSONS.find((l) => l.id === c.id);
      return l && c.accuracy >= l.passMark;
    }).length;
    const pct     = Math.round((done / total) * 100);
    const bestWpm = completed.length ? Math.max(...completed.map((c) => c.wpm)) : 0;
    const avgAcc  = completed.length
      ? Math.round(completed.reduce((s, c) => s + c.accuracy, 0) / completed.length)
      : 0;
    return { total, done, pct, bestWpm, avgAcc };
  }, [completed]);

  const handleComplete = useCallback(
    (lessonId: string, wpm: number, accuracy: number) => {
      setCompleted((prev) => {
        const filtered = prev.filter((c) => c.id !== lessonId);
        return [...filtered, { id: lessonId, wpm, accuracy, completedAt: new Date().toISOString() }];
      });
      setActiveLesson(null);
    },
    []
  );

  return (
    <div className="container-main py-10 md:py-16 flex flex-col gap-10">

      {/* ── Page header ── */}
      <div className="flex flex-col gap-3">
        <p className="eyebrow">Curriculum</p>
        <h1 className="page-h1 max-w-xl">
          Type with<br />
          <em className="italic">structure.</em>
        </h1>
        <p className="text-muted-foreground text-base leading-relaxed max-w-lg font-sans">
          12 progressive lessons — from home row foundations to code operators.
          Each lesson unlocks the next. Pass the mark, earn the next challenge.
        </p>
      </div>

      {/* ── Stats strip ── */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { icon: <Target size={14} />, value: `${stats.done}/${stats.total}`, label: "Lessons Passed" },
          { icon: <Trophy size={14} />,   value: stats.bestWpm > 0 ? `${stats.bestWpm}` : "—", label: "Best WPM" },
          { icon: <Zap size={14} />,      value: stats.avgAcc > 0 ? `${stats.avgAcc}%` : "—", label: "Avg Accuracy" },
        ].map(({ icon, value, label }) => (
          <div key={label} className="border border-border rounded bg-card px-4 py-4 flex flex-col gap-2">
            <div className="text-muted-foreground">{icon}</div>
            <span className="font-mono font-bold text-2xl tabular-nums">{value}</span>
            <span className="text-[11px] text-muted-foreground font-mono uppercase tracking-widest">{label}</span>
          </div>
        ))}
      </div>

      {/* ── Overall progress bar ── */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-[11px] text-muted-foreground font-mono">
          <span>Overall progress</span>
          <span className="tabular-nums">{stats.pct}%</span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-foreground rounded-full transition-all duration-700"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* ── Difficulty legend ── */}
      <div className="flex items-center gap-4 flex-wrap">
        <span className="text-[11px] text-muted-foreground font-mono">Difficulty:</span>
        {(["beginner", "intermediate", "advanced"] as const).map((d) => {
          const c = DIFFICULTY_COLORS[d];
          return (
            <div key={d} className={cn("flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded border", c.text, c.border, c.bg)}>
              {d}
            </div>
          );
        })}
      </div>

      {/* ── Lesson list ── */}
      <div className="flex flex-col gap-2">
        {LESSONS.map((lesson) => {
          const comp   = completed.find((c) => c.id === lesson.id);
          const locked = !isLessonUnlocked(lesson, completed);
          return (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              completed={comp}
              unlocked={!locked}
              onStart={() => setActiveLesson(lesson)}
            />
          );
        })}
      </div>

      {/* ── Bottom CTA hint ── */}
      <div className="border-t border-border pt-6 flex items-center gap-4">
        <BookOpen size={14} className="text-muted-foreground shrink-0" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Complete all 12 lessons to unlock your{" "}
          <a href="/certificate" className="text-foreground underline underline-offset-2 hover:opacity-80 transition-opacity">
            Typing Certificate
          </a>
          . Your progress is saved automatically.
        </p>
      </div>

      {/* ── Practice modal ── */}
      {activeLesson && (
        <PracticeModal
          lesson={activeLesson}
          onClose={() => setActiveLesson(null)}
          onComplete={(wpm, acc) => handleComplete(activeLesson.id, wpm, acc)}
        />
      )}
    </div>
  );
}
