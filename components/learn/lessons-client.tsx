"use client";

import React, { useState, useCallback, useMemo } from "react";
import { LESSONS, isLessonUnlocked, DIFFICULTY_COLORS, type Lesson, type CompletedLesson } from "@/lib/lessons";
import { cn } from "@/lib/utils";
import { Lock, CheckCircle2, ChevronRight, Loader2, BookOpen, Trophy, Target,
  Home, ArrowUp, ArrowDown, Type, FileText, CaseSensitive, Hash, Asterisk,
  AtSign, Braces, Code2, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LessonsClientProps {
  initialCompleted: CompletedLesson[];
}

// ── Inline Lesson Practice Modal ──────────────────────────────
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

  // Fetch passage on mount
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

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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

    // Check if done
    if (newTyped.length >= passage.length) {
      const elapsed = (Date.now() - startTime) / 1000 / 60; // minutes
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
  }, [typed, passage, started, startTime]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch("/api/lessons/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, wpm: result.wpm, accuracy: result.accuracy }),
      });
    } catch { /* ignore */ } finally {
      setSaving(false);
      onComplete(result.wpm, result.accuracy);
    }
  };

  // Render typed characters colored
  const renderPassage = () => {
    return passage.split("").map((char, i) => {
      const t = typed[i];
      let cls = "text-muted-foreground";
      if (t !== undefined) {
        cls = t === char ? "text-emerald-400" : "text-red-400 underline";
      }
      if (i === typed.length && !finished) cls += " border-b-2 border-foreground animate-pulse";
      return (
        <span key={i} className={cls}>
          {char === "\n" ? "↵\n" : char}
        </span>
      );
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg w-full max-w-2xl flex flex-col gap-5 p-6 shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <span>{lesson.icon}</span> {lesson.title}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">{lesson.subtitle}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl leading-none">×</button>
        </div>

        {loadingText ? (
          <div className="flex justify-center py-8">
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : finished ? (
          // Result screen
          <div className="flex flex-col items-center gap-6 py-4">
            <div className="flex gap-8">
              <div className="flex flex-col items-center">
                <span className="font-mono font-bold text-3xl text-foreground">{result.wpm}</span>
                <span className="text-xs text-muted-foreground font-mono">WPM</span>
              </div>
              <div className="flex flex-col items-center">
                <span className={cn(
                  "font-mono font-bold text-3xl",
                  result.accuracy >= lesson.passMark ? "text-emerald-400" : "text-red-400"
                )}>
                  {result.accuracy}%
                </span>
                <span className="text-xs text-muted-foreground font-mono">Accuracy</span>
              </div>
            </div>
            <p className={cn(
              "text-sm font-medium",
              result.accuracy >= lesson.passMark ? "text-emerald-400" : "text-yellow-400"
            )}>
              {result.accuracy >= lesson.passMark
                ? "✓ Lesson passed! Great work."
                : `Need ${lesson.passMark}% accuracy to pass. Try again!`}
            </p>
            <div className="flex gap-3">
              <Button variant="outline" size="sm" onClick={onClose}>
                Back to lessons
              </Button>
              {result.accuracy >= lesson.passMark && (
                <Button size="sm" onClick={handleSave} disabled={saving} className="gap-2">
                  {saving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                  Save & Continue
                </Button>
              )}
              {result.accuracy < lesson.passMark && (
                <Button size="sm" onClick={() => {
                  setTyped(""); setStarted(false); setFinished(false); setLoadingText(true);
                  fetch("/api/lesson-corpus", {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ lessonId: lesson.id }),
                  }).then(r => r.json()).then((d: { text: string }) => {
                    setPassage(d.text); setLoadingText(false);
                  }).catch(() => setLoadingText(false));
                }}>
                  Try again
                </Button>
              )}
            </div>
          </div>
        ) : (
          // Typing screen
          <div className="flex flex-col gap-4">
            {!started && (
              <p className="text-xs text-muted-foreground text-center font-mono">
                Start typing to begin · Backspace to correct
              </p>
            )}
            <div
              className="font-mono text-base leading-loose p-4 bg-background border border-border rounded whitespace-pre-wrap break-words cursor-text select-none"
              style={{ minHeight: 120 }}
              onClick={() => textareaRef.current?.focus()}
            >
              {renderPassage()}
            </div>
            {/* Hidden textarea to capture keystrokes */}
            <textarea
              ref={textareaRef}
              className="opacity-0 absolute -z-10 w-0 h-0"
              value={typed}
              onKeyDown={handleKeyDown}
              onChange={() => {/* handled by keydown */}}
              autoFocus
            />
            <p className="text-xs text-muted-foreground text-center">
              {typed.length} / {passage.length} characters
              {started && " · typing..."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Lesson icon map — Lucide only, no emojis ──────────────────
const LESSON_ICONS: Record<string, LucideIcon> = {
  "home-row":       Home,
  "top-row":        ArrowUp,
  "bottom-row":     ArrowDown,
  "full-alphabet":  Type,
  "common-words":   FileText,
  "capital-letters":CaseSensitive,
  "numbers":        Hash,
  "punctuation":    Asterisk,
  "symbols":        AtSign,
  "brackets":       Braces,
  "code-operators": Code2,
  "speed-burst":    Zap,
};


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
  const diff = DIFFICULTY_COLORS[lesson.difficulty];
  const passed = completed && completed.accuracy >= lesson.passMark;

  return (
    <div
      className={cn(
        "border rounded bg-card p-4 flex items-start gap-4 transition-all duration-200",
        unlocked ? "hover:border-muted-foreground cursor-pointer" : "opacity-50 cursor-not-allowed",
        passed && "border-emerald-500/30 bg-emerald-950/10"
      )}
      onClick={unlocked ? onStart : undefined}
    >
      {/* Order + icon */}
      <div className="shrink-0 flex flex-col items-center gap-1.5 w-10">
        <div className="w-8 h-8 rounded border border-border flex items-center justify-center text-muted-foreground bg-secondary/50">
          {React.createElement(LESSON_ICONS[lesson.id] ?? BookOpen, { size: 15 })}
        </div>
        <span className="text-[9px] text-muted-foreground font-mono tabular-nums">#{lesson.order}</span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-semibold text-sm">{lesson.title}</span>
          <span className={cn("text-[10px] font-mono px-1.5 py-0.5 rounded border", diff.text, diff.border, diff.bg)}>
            {lesson.difficulty}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mb-2">{lesson.description}</p>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-mono">
          <span>~{lesson.estimatedMinutes}m</span>
          {lesson.targetKeys.length > 0 && (
            <span className="truncate max-w-[200px]">
              Keys: {lesson.targetKeys.slice(0, 8).join(" ")}
              {lesson.targetKeys.length > 8 && "..."}
            </span>
          )}
          <span>Pass: {lesson.passMark}%</span>
        </div>
      </div>

      {/* Status */}
      <div className="shrink-0 flex flex-col items-end gap-1">
        {!unlocked ? (
          <Lock size={14} className="text-muted-foreground" />
        ) : passed ? (
          <>
            <CheckCircle2 size={14} className="text-emerald-400" />
            <span className="text-[10px] font-mono text-muted-foreground">{completed!.wpm} WPM</span>
            <span className="text-[10px] font-mono text-emerald-400">{completed!.accuracy}%</span>
          </>
        ) : completed ? (
          <>
            <span className="text-[10px] font-mono text-yellow-400">Retry</span>
            <ChevronRight size={14} className="text-muted-foreground" />
          </>
        ) : (
          <ChevronRight size={14} className="text-muted-foreground" />
        )}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────
export function LessonsClient({ initialCompleted }: LessonsClientProps) {
  const [completed, setCompleted] = useState<CompletedLesson[]>(initialCompleted);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);

  const stats = useMemo(() => {
    const total     = LESSONS.length;
    const done      = completed.filter((c) => {
      const l = LESSONS.find((l) => l.id === c.id);
      return l && c.accuracy >= l.passMark;
    }).length;
    const pct       = Math.round((done / total) * 100);
    const bestWpm   = completed.length ? Math.max(...completed.map((c) => c.wpm)) : 0;
    const avgAcc    = completed.length
      ? Math.round(completed.reduce((s, c) => s + c.accuracy, 0) / completed.length)
      : 0;
    return { total, done, pct, bestWpm, avgAcc };
  }, [completed]);

  const handleComplete = useCallback((lessonId: string, wpm: number, accuracy: number) => {
    setCompleted((prev) => {
      const filtered = prev.filter((c) => c.id !== lessonId);
      return [...filtered, { id: lessonId, wpm, accuracy, completedAt: new Date().toISOString() }];
    });
    setActiveLesson(null);
  }, []);

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-8">

      {/* Header */}
      <div>
        <h1 className="page-h1 flex items-center gap-3">
          <BookOpen size={26} />
          Typing Curriculum
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          12 progressive lessons — from home row to code operators
        </p>
      </div>

      {/* Progress summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { icon: <Target size={16} />, value: `${stats.done}/${stats.total}`, label: "Lessons Passed" },
          { icon: <Trophy size={16} />, value: `${stats.bestWpm}`, label: "Best WPM" },
          { icon: <CheckCircle2 size={16} />, value: `${stats.avgAcc}%`, label: "Avg Accuracy" },
        ].map(({ icon, value, label }) => (
          <div key={label} className="border border-border rounded bg-card px-4 py-3 flex flex-col gap-1">
            <div className="text-muted-foreground">{icon}</div>
            <span className="font-mono font-bold text-xl">{value}</span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>

      {/* Overall progress bar */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-muted-foreground font-mono">
          <span>Overall progress</span>
          <span>{stats.pct}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-foreground rounded-full transition-all duration-700"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Lesson grid */}
      <div className="flex flex-col gap-3">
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

      {/* Practice modal */}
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
