"use client";

import { useEffect, useRef } from "react";
import type { ViolationType } from "@/lib/exam/proctoring";

interface ViolationToastProps {
  type:         ViolationType;
  warningCount: number;  // 1, 2, or 3
  maxWarnings:  number;
  onDismiss:    () => void;
}

const VIOLATION_LABELS: Record<ViolationType, string> = {
  fullscreen_exit:   "Fullscreen Exit Detected",
  tab_switch:        "Tab Switch Detected",
  window_blur:       "Window Switch Detected",
  paste_attempt:     "Paste Attempt Blocked",
  devtools_detected: "Developer Tools Detected",
};

const VIOLATION_DETAIL: Record<ViolationType, string> = {
  fullscreen_exit:   "You exited fullscreen mode. Return to fullscreen immediately.",
  tab_switch:        "You switched to another tab. This is a proctoring violation.",
  window_blur:       "You switched away from this window. Stay on the exam screen.",
  paste_attempt:     "Pasting is not permitted during the exam. Your attempt was blocked.",
  devtools_detected: "Browser developer tools appear to be open. Close them immediately.",
};

export function ViolationToast({ type, warningCount, maxWarnings, onDismiss }: ViolationToastProps) {
  const remaining = maxWarnings - warningCount;
  const isFinal   = warningCount >= maxWarnings;

  // Auto-dismiss after 8 seconds (but NOT for final warning — user must explicitly read it)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!isFinal) {
      timerRef.current = setTimeout(onDismiss, 8000);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [isFinal, onDismiss]);

  return (
    /* Full-viewport overlay — blocks ALL interaction until dismissed */
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className={`w-full max-w-md mx-4 rounded-2xl border-2 p-8 shadow-2xl text-center ${
        isFinal
          ? "border-red-500 bg-red-950 text-white"
          : "border-orange-400 bg-orange-950 text-white"
      }`}>
        {/* Warning badge */}
        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-5 ${
          isFinal ? "bg-red-500 text-white" : "bg-orange-500 text-white"
        }`}>
          ⚠ Warning {warningCount} of {maxWarnings}
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold mb-2">
          {isFinal ? "EXAM FORFEITED" : VIOLATION_LABELS[type]}
        </h2>

        {/* Detail */}
        <p className={`text-sm mb-6 ${isFinal ? "text-red-200" : "text-orange-200"}`}>
          {isFinal
            ? "You have reached the maximum number of violations. Your exam attempt has been automatically forfeited and recorded."
            : VIOLATION_DETAIL[type]}
        </p>

        {/* Remaining warnings */}
        {!isFinal && (
          <div className="flex justify-center gap-2 mb-6">
            {Array.from({ length: maxWarnings }).map((_, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full ${
                  i < warningCount ? "bg-orange-400" : "bg-white/20"
                }`}
              />
            ))}
          </div>
        )}

        {!isFinal && remaining > 0 && (
          <p className="text-xs text-orange-300 mb-6">
            {remaining} violation{remaining !== 1 ? "s" : ""} remaining before exam forfeit.
          </p>
        )}

        {/* Dismiss button */}
        <button
          onClick={onDismiss}
          className={`w-full py-3 rounded-xl font-bold text-sm transition-colors ${
            isFinal
              ? "bg-red-500 hover:bg-red-600 text-white"
              : "bg-orange-500 hover:bg-orange-600 text-white"
          }`}
        >
          {isFinal ? "Return to Exam Hub" : "I Understand — Return to Exam"}
        </button>

        {!isFinal && (
          <p className="text-xs text-orange-400/60 mt-3">
            This notice will dismiss automatically in 8 seconds
          </p>
        )}
      </div>
    </div>
  );
}
