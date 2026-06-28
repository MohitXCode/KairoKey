"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useProctoring, type ViolationType } from "@/lib/exam/proctoring";
import { EXAM_MODULES, MAX_WARNINGS } from "@/lib/exam/modules";
import { ViolationToast } from "@/components/exam/violation-toast";
import { ModuleTyping } from "@/components/exam/module-typing";
import { Shield, CheckCircle2, XCircle, Lock, Maximize2, Loader2 } from "lucide-react";

type ExamPhase =
  | "fullscreen_required"
  | "loading_content"
  | "practicing"
  | "module_result"
  | "forfeited"
  | "exam_complete"
  | "error";

interface ModuleResult {
  index:    number;
  wpm:      number;
  accuracy: number;
  passed:   boolean;
}

interface ViolationState {
  visible:      boolean;
  type:         ViolationType;
  count:        number;
  forfeited:    boolean;
}

export function ExamRoom() {
  const router = useRouter();

  // Exam state
  const [attemptId, setAttemptId]         = useState<string | null>(null);
  const [currentModule, setCurrentModule] = useState(0);
  const [phase, setPhase]                 = useState<ExamPhase>("fullscreen_required");
  const [content, setContent]             = useState<string>("");
  const [passageKey, setPassageKey]       = useState(0);
  const [moduleResults, setModuleResults] = useState<ModuleResult[]>([]);
  const [lastModuleResult, setLastModuleResult] = useState<ModuleResult | null>(null);
  const [examPassed, setExamPassed]       = useState(false);
  const [certId, setCertId]               = useState<string | null>(null);
  const [errorMsg, setErrorMsg]           = useState<string>("");

  // Violation state
  const [violation, setViolation] = useState<ViolationState>({
    visible: false, type: "tab_switch", count: 0, forfeited: false,
  });

  const attemptIdRef = useRef<string | null>(null);
  const moduleRef    = useRef(0);
  const violationCountRef = useRef(0);

  useEffect(() => { moduleRef.current = currentModule; }, [currentModule]);
  useEffect(() => { attemptIdRef.current = attemptId; }, [attemptId]);

  // ── Load attemptId from sessionStorage ───────────────────────────────────
  useEffect(() => {
    const stored = sessionStorage.getItem("kk_exam_attempt_id");
    if (!stored) {
      router.push("/exam");
      return;
    }
    setAttemptId(stored);
    attemptIdRef.current = stored;
  }, [router]);

  // ── Proctoring callbacks ──────────────────────────────────────────────────
  const handleViolation = useCallback(async (type: ViolationType, count: number) => {
    violationCountRef.current = count;
    const forfeited = count >= MAX_WARNINGS;

    setViolation({ visible: true, type, count, forfeited });

    // Log to server (non-blocking)
    const id = attemptIdRef.current;
    if (id) {
      fetch("/api/exam/violation", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId:   id,
          type,
          moduleIndex: moduleRef.current,
          timestamp:   new Date().toISOString(),
        }),
      }).catch(() => { /* non-critical */ });
    }

    if (forfeited) {
      setPhase("forfeited");
    }
  }, []);

  const handleForfeited = useCallback(() => {
    setPhase("forfeited");
    setViolation(prev => ({ ...prev, forfeited: true, visible: true }));
  }, []);

  const { isFullscreen, requestFullscreen } = useProctoring({
    moduleIndex:  currentModule,
    onViolation:  handleViolation,
    onForfeited:  handleForfeited,
    active:       phase === "practicing" || phase === "module_result",
  });

  // ── Check fullscreen on mount ─────────────────────────────────────────────
  useEffect(() => {
    const inFS = !!document.fullscreenElement;
    if (inFS && attemptId) {
      loadContent(0);
    } else if (attemptId) {
      setPhase("fullscreen_required");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  // Respond to fullscreen change
  useEffect(() => {
    if (isFullscreen && phase === "fullscreen_required" && attemptId) {
      loadContent(currentModule);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen, phase, attemptId]);

  // ── Load module content ───────────────────────────────────────────────────
  const loadContent = useCallback(async (modIndex: number) => {
    setPhase("loading_content");
    try {
      const res = await fetch(`/api/exam/content?module=${modIndex}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(d.error ?? `HTTP ${res.status}`);
      }
      const data = await res.json() as { content_text: string };
      setContent(data.content_text);
      setPassageKey(k => k + 1);
      setPhase("practicing");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Failed to load content");
      setPhase("error");
    }
  }, []);

  // ── Module completion handler ─────────────────────────────────────────────
  const handleModuleComplete = useCallback(async (result: {
    wpm: number; accuracy: number; duration_ms: number; passages_completed: number;
  }) => {
    if (!attemptIdRef.current) return;

    const modDef  = EXAM_MODULES[currentModule];
    const passed  = result.accuracy >= modDef.accuracy_gate && result.wpm >= modDef.wpm_gate;
    const modResult: ModuleResult = { index: currentModule, wpm: result.wpm, accuracy: result.accuracy, passed };

    setLastModuleResult(modResult);
    setModuleResults(prev => [...prev, modResult]);
    setPhase("module_result");

    // Submit to server
    try {
      const res = await fetch("/api/exam/module-complete", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId:          attemptIdRef.current,
          moduleIndex:        currentModule,
          wpm:                result.wpm,
          accuracy:           result.accuracy,
          duration_ms:        result.duration_ms,
          passages_completed: result.passages_completed,
        }),
      });

      if (res.ok) {
        const data = await res.json() as {
          all_complete: boolean;
          exam_passed: boolean;
          certificate_id: string | null;
        };
        if (data.all_complete) {
          setExamPassed(data.exam_passed);
          if (data.certificate_id) setCertId(data.certificate_id);
          setPhase("exam_complete");
          sessionStorage.removeItem("kk_exam_attempt_id");
        }
      }
    } catch { /* allow module_result phase to handle UX */ }
  }, [currentModule]);

  // ── Advance to next module ────────────────────────────────────────────────
  const advanceModule = () => {
    const next = currentModule + 1;
    if (next >= EXAM_MODULES.length) {
      setPhase("exam_complete");
    } else {
      setCurrentModule(next);
      moduleRef.current = next;
      loadContent(next);
    }
  };

  // ── Dismiss violation toast ───────────────────────────────────────────────
  const dismissViolation = () => {
    if (violation.forfeited) {
      router.push("/exam");
      return;
    }
    setViolation(prev => ({ ...prev, visible: false }));
    // Re-request fullscreen if they left it
    if (!document.fullscreenElement) {
      requestFullscreen();
    }
  };

  // ── Header strip ─────────────────────────────────────────────────────────
  const headerBar = (
    <div className="fixed top-0 left-0 right-0 z-50 bg-zinc-950 border-b border-zinc-800 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Shield size={16} className="text-amber-500" />
        <span className="text-sm font-semibold text-white">KairoKey Final Exam</span>
        <span className="text-xs text-zinc-500 font-mono">PROCTORED</span>
      </div>
      <div className="flex items-center gap-4">
        {/* Module progress dots */}
        <div className="flex items-center gap-1.5">
          {EXAM_MODULES.map((_, i) => {
            const done = moduleResults.some(r => r.index === i);
            const active = i === currentModule && phase === "practicing";
            return (
              <div key={i} className={`w-2.5 h-2.5 rounded-full transition-colors ${
                done
                  ? moduleResults.find(r => r.index === i)?.passed ? "bg-green-500" : "bg-red-500"
                  : active ? "bg-amber-400 animate-pulse" : "bg-zinc-700"
              }`} />
            );
          })}
        </div>
        <span className="text-xs font-mono text-zinc-400">
          Module {currentModule + 1} / {EXAM_MODULES.length}
        </span>
        {/* Violation count */}
        {violation.count > 0 && (
          <span className="text-xs font-mono text-orange-400">
            ⚠ {violation.count}/{MAX_WARNINGS}
          </span>
        )}
      </div>
    </div>
  );

  // ── PHASE: fullscreen required ────────────────────────────────────────────
  if (phase === "fullscreen_required") {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-6 px-4">
        {headerBar}
        <Maximize2 size={40} className="text-amber-400" />
        <div className="text-center">
          <h2 className="text-xl font-bold mb-2">Fullscreen Required</h2>
          <p className="text-zinc-400 text-sm max-w-sm">
            This exam must be taken in fullscreen mode. Click below to enter fullscreen and begin.
          </p>
        </div>
        <button
          onClick={requestFullscreen}
          className="px-8 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-colors"
        >
          Enter Fullscreen & Start Exam
        </button>
      </div>
    );
  }

  // ── PHASE: loading content ────────────────────────────────────────────────
  if (phase === "loading_content") {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4">
        {headerBar}
        <Loader2 size={28} className="text-amber-400 animate-spin" />
        <p className="text-zinc-400 text-sm font-mono">Generating exam content…</p>
      </div>
    );
  }

  // ── PHASE: error ──────────────────────────────────────────────────────────
  if (phase === "error") {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4 px-4">
        {headerBar}
        <XCircle size={32} className="text-red-400" />
        <p className="text-sm text-zinc-400">{errorMsg}</p>
        <button onClick={() => loadContent(currentModule)} className="px-6 py-2 bg-zinc-800 rounded-lg text-sm hover:bg-zinc-700">
          Retry
        </button>
      </div>
    );
  }

  // ── PHASE: forfeited ──────────────────────────────────────────────────────
  if (phase === "forfeited") {
    return (
      <div className="min-h-screen bg-red-950 text-white flex flex-col items-center justify-center gap-6 px-4">
        {headerBar}
        <Shield size={40} className="text-red-400" />
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Exam Forfeited</h2>
          <p className="text-red-300 text-sm max-w-sm">
            You received {MAX_WARNINGS} proctoring violations. This attempt has been automatically
            forfeited and logged. This counts toward your 3-attempt limit.
          </p>
        </div>
        <button onClick={() => { sessionStorage.removeItem("kk_exam_attempt_id"); router.push("/exam"); }}
          className="px-6 py-3 bg-red-700 hover:bg-red-800 rounded-xl font-bold transition-colors">
          Return to Exam Hub
        </button>
      </div>
    );
  }

  // ── PHASE: exam complete ──────────────────────────────────────────────────
  if (phase === "exam_complete") {
    return (
      <div className={`min-h-screen text-white flex flex-col items-center justify-center gap-6 px-4 ${examPassed ? "bg-zinc-950" : "bg-zinc-950"}`}>
        {headerBar}
        {examPassed
          ? <CheckCircle2 size={48} className="text-green-400" />
          : <XCircle size={48} className="text-red-400" />}
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">{examPassed ? "Exam Passed!" : "Exam Failed"}</h2>
          <p className="text-zinc-400 text-sm max-w-sm">
            {examPassed
              ? "Congratulations! You have passed all 4 modules and earned your Path Master Certificate."
              : "You did not meet the requirements for all modules. Check your results for details."}
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => router.push(`/exam/result/${attemptId}`)}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-600 rounded-xl font-bold transition-colors">
            View Results
          </button>
          {examPassed && certId && (
            <button onClick={() => router.push(`/exam/certificate/${certId}`)}
              className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-xl font-bold transition-colors">
              View Certificate
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── PHASE: module_result ──────────────────────────────────────────────────
  if (phase === "module_result" && lastModuleResult) {
    const modDef = EXAM_MODULES[lastModuleResult.index];
    const isLast = lastModuleResult.index >= EXAM_MODULES.length - 1;
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-6 px-4">
        {headerBar}
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center space-y-5">
          {lastModuleResult.passed
            ? <CheckCircle2 size={36} className="text-green-400 mx-auto" />
            : <XCircle size={36} className="text-red-400 mx-auto" />}
          <div>
            <p className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-1">{modDef.title}</p>
            <h2 className="text-xl font-bold">{lastModuleResult.passed ? "Module Passed" : "Module Failed"}</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-zinc-800 p-4">
              <p className="text-2xl font-bold font-mono">{lastModuleResult.wpm}</p>
              <p className="text-xs text-zinc-400">WPM {!lastModuleResult.passed && `(need ${modDef.wpm_gate})`}</p>
            </div>
            <div className="rounded-xl bg-zinc-800 p-4">
              <p className="text-2xl font-bold font-mono">{lastModuleResult.accuracy}%</p>
              <p className="text-xs text-zinc-400">accuracy {!lastModuleResult.passed && `(need ${modDef.accuracy_gate}%)`}</p>
            </div>
          </div>
          {!lastModuleResult.passed && (
            <p className="text-xs text-red-400">
              This module was not passed. The exam will be marked as failed.
            </p>
          )}
          <button
            onClick={isLast
              ? () => { setPhase("exam_complete"); sessionStorage.removeItem("kk_exam_attempt_id"); }
              : advanceModule}
            className="w-full py-3 bg-amber-500 hover:bg-amber-600 rounded-xl font-bold transition-colors"
          >
            {isLast ? "See Final Results" : `Continue to Module ${lastModuleResult.index + 2}`}
          </button>
        </div>
      </div>
    );
  }

  // ── PHASE: practicing ────────────────────────────────────────────────────
  const modDef = EXAM_MODULES[currentModule];
  return (
    <div className="min-h-screen bg-white text-foreground flex flex-col">
      {headerBar}

      {/* Violation toast overlay */}
      {violation.visible && (
        <ViolationToast
          type={violation.type}
          warningCount={violation.count}
          maxWarnings={MAX_WARNINGS}
          onDismiss={dismissViolation}
        />
      )}

      <div className="flex-1 pt-[60px] px-4 py-8 max-w-3xl mx-auto w-full">

        {/* Module header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              {modDef.title} · {modDef.unit_range}
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              Req: {modDef.wpm_gate} WPM · {modDef.accuracy_gate}% acc
            </span>
          </div>
          <h1 className="text-2xl font-bold">{modDef.subtitle}</h1>
          <p className="text-sm text-muted-foreground mt-1">{modDef.description}</p>
        </div>

        {/* Module dots */}
        <div className="flex items-center gap-2 mb-8">
          {EXAM_MODULES.map((m, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono border ${
                i === currentModule
                  ? "border-primary bg-primary/10 text-primary"
                  : i < currentModule
                  ? "border-green-300 bg-green-50 text-green-700"
                  : "border-border bg-muted/30 text-muted-foreground/50"
              }`}>
                {i < currentModule ? <CheckCircle2 size={10} /> : i === currentModule ? null : <Lock size={10} />}
                M{i + 1}
              </div>
              {i < EXAM_MODULES.length - 1 && (
                <div className={`h-px w-4 ${i < currentModule ? "bg-green-300" : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Typing interface */}
        <ModuleTyping
          moduleIndex={currentModule}
          content={content}
          duration_ms={modDef.duration_ms}
          onComplete={handleModuleComplete}
          passageKey={passageKey}
          paused={violation.visible}
        />
      </div>
    </div>
  );
}
