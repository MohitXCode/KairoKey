"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Shield, Monitor, Eye, Clipboard, AlertTriangle,
  CheckSquare, Square, ChevronRight, Maximize2
} from "lucide-react";

const RULES = [
  {
    icon: <Monitor size={18} />,
    title: "Remain in fullscreen at all times",
    detail: "Exiting fullscreen triggers a violation. Three violations forfeit your attempt.",
  },
  {
    icon: <Eye size={18} />,
    title: "Do not switch tabs, windows, or applications",
    detail: "Tab switches and Alt+Tab are detected and logged. This includes opening other browser windows.",
  },
  {
    icon: <Clipboard size={18} />,
    title: "No copy-paste, no external assistance",
    detail: "Pasting text is detected and blocked. Using AI tools, notes, or other references is a violation of exam integrity.",
  },
  {
    icon: <AlertTriangle size={18} />,
    title: "No developer tools",
    detail: "Opening browser DevTools (F12, Ctrl+Shift+I) is detected and constitutes a violation.",
  },
];

const ACKNOWLEDGEMENTS = [
  "I will remain in fullscreen mode for the entire duration of the exam.",
  "I will not switch browser tabs, open new windows, or leave the exam page.",
  "I will not paste any text or use any external assistance tools.",
  "I understand that 3 violations will immediately forfeit my exam attempt.",
];

export default function ExamBriefingPage() {
  const router = useRouter();
  const [checked, setChecked] = useState<boolean[]>(new Array(ACKNOWLEDGEMENTS.length).fill(false));
  const [starting, setStarting] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const allChecked = checked.every(Boolean);

  const toggle = (i: number) => {
    setChecked(prev => {
      const next = [...prev];
      next[i] = !next[i];
      return next;
    });
  };

  const handleStart = async () => {
    if (!allChecked || starting) return;
    setStarting(true);
    setError(null);

    try {
      // Request fullscreen first — must be in a user gesture
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // Some browsers may deny fullscreen; still let them proceed
      console.warn("[briefing] Fullscreen request denied");
    }

    // Create exam attempt
    try {
      const res = await fetch("/api/exam/start", { method: "POST" });
      const data = await res.json() as { attemptId?: string; error?: string; cooldownUntil?: string };

      if (!res.ok) {
        if (data.error === "Exam already in progress") {
          router.push("/exam/session");
          return;
        }
        setError(data.error ?? `Error ${res.status}`);
        setStarting(false);
        return;
      }

      // Store attemptId in sessionStorage (not localStorage — disappears on tab close)
      sessionStorage.setItem("kk_exam_attempt_id", data.attemptId ?? "");
      router.push("/exam/session");
    } catch {
      setError("Failed to start exam. Please try again.");
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <div className="border-b border-border bg-card/50 px-6 py-4 flex items-center gap-3">
        <Shield size={18} className="text-amber-500" />
        <span className="font-semibold text-sm">KairoKey Path Master Exam — Pre-Exam Briefing</span>
      </div>

      <div className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-2xl space-y-8">

          {/* Hero */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-400/20 mb-6">
              <Shield size={28} className="text-amber-500" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-3">Exam Rules & Conduct</h1>
            <p className="text-muted-foreground max-w-md mx-auto">
              Read every rule carefully. This is a proctored environment.
              Violations are logged and cannot be reversed.
            </p>
          </div>

          {/* Rules */}
          <div className="space-y-3">
            {RULES.map((rule, i) => (
              <div key={i} className="flex items-start gap-4 p-5 rounded-xl border border-border bg-card">
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-red-500/10 border border-red-400/20 flex items-center justify-center text-red-500">
                  {rule.icon}
                </div>
                <div>
                  <p className="font-semibold text-sm mb-1">{rule.title}</p>
                  <p className="text-xs text-muted-foreground">{rule.detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Warning box */}
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 flex items-start gap-3">
            <AlertTriangle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-700 mb-1">Violation = Warning. 3 Warnings = Forfeit.</p>
              <p className="text-xs text-red-600">
                A forfeited attempt counts toward your 3-attempt limit.
                You have <strong>3 total attempts</strong> to pass this exam.
                Treat each one seriously.
              </p>
            </div>
          </div>

          {/* Fullscreen notice */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 flex items-start gap-3">
            <Maximize2 size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-700 mb-1">Fullscreen will be requested</p>
              <p className="text-xs text-amber-600">
                When you click &quot;Enter Exam&quot;, your browser will enter fullscreen mode.
                Exiting fullscreen at any time during the exam will trigger a violation.
                Ensure you are ready before proceeding.
              </p>
            </div>
          </div>

          {/* Acknowledgements */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              I acknowledge and agree:
            </p>
            {ACKNOWLEDGEMENTS.map((text, i) => (
              <button
                key={i}
                onClick={() => toggle(i)}
                className="w-full flex items-start gap-3 text-left group"
              >
                <div className={`flex-shrink-0 mt-0.5 transition-colors ${checked[i] ? "text-primary" : "text-muted-foreground/40 group-hover:text-muted-foreground"}`}>
                  {checked[i] ? <CheckSquare size={18} /> : <Square size={18} />}
                </div>
                <span className={`text-sm transition-colors ${checked[i] ? "text-foreground" : "text-muted-foreground"}`}>
                  {text}
                </span>
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Enter button */}
          <button
            onClick={handleStart}
            disabled={!allChecked || starting}
            className={`w-full py-4 rounded-xl font-bold text-base transition-all flex items-center justify-center gap-2 ${
              allChecked && !starting
                ? "bg-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-500/20"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }`}
          >
            {starting ? (
              "Starting exam…"
            ) : (
              <>
                <Maximize2 size={16} />
                Enter Exam — Request Fullscreen
                <ChevronRight size={16} />
              </>
            )}
          </button>

          {!allChecked && (
            <p className="text-xs text-center text-muted-foreground">
              Check all {ACKNOWLEDGEMENTS.length} boxes above to proceed
            </p>
          )}

        </div>
      </div>
    </div>
  );
}
