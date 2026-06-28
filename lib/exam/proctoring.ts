/**
 * lib/exam/proctoring.ts
 *
 * Client-side proctoring hook for the KairoKey Final Exam.
 * No camera, no microphone — enforcement is behavioural:
 *   - Fullscreen enforcement
 *   - Tab/window switch detection
 *   - Paste blocking
 *   - Right-click / context menu blocking
 *   - DevTools shortcut blocking
 *   - DevTools open detection (width delta heuristic)
 */

"use client";

import { useEffect, useCallback, useRef, useState } from "react";
import { MAX_WARNINGS } from "./modules";

export type ViolationType =
  | "fullscreen_exit"
  | "tab_switch"
  | "window_blur"
  | "paste_attempt"
  | "devtools_detected";

export interface Violation {
  type:         ViolationType;
  timestamp:    string;
  module_index: number;
}

interface ProctoringOptions {
  /** Current module index (0-3), used to tag violations */
  moduleIndex:   number;
  /** Called when a new violation is detected. Count is the NEW total warnings. */
  onViolation:   (type: ViolationType, count: number) => void;
  /** Called when warnings reach MAX_WARNINGS */
  onForfeited:   () => void;
  /** Whether proctoring is currently active */
  active:        boolean;
}

interface ProctoringState {
  warnings:        number;
  violations:      Violation[];
  isFullscreen:    boolean;
  requestFullscreen: () => Promise<void>;
  exitFullscreen:  () => Promise<void>;
}

export function useProctoring({
  moduleIndex,
  onViolation,
  onForfeited,
  active,
}: ProctoringOptions): ProctoringState {
  const [warnings, setWarnings]       = useState(0);
  const [violations, setViolations]   = useState<Violation[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Use ref so event handlers always see latest count without re-registering
  const warningsRef    = useRef(0);
  const activeRef      = useRef(active);
  const moduleIndexRef = useRef(moduleIndex);

  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { moduleIndexRef.current = moduleIndex; }, [moduleIndex]);

  // Track initial fullscreen state
  useEffect(() => {
    setIsFullscreen(!!document.fullscreenElement);
  }, []);

  const recordViolation = useCallback((type: ViolationType) => {
    if (!activeRef.current) return;

    const v: Violation = {
      type,
      timestamp:    new Date().toISOString(),
      module_index: moduleIndexRef.current,
    };

    const newCount = warningsRef.current + 1;
    warningsRef.current = newCount;
    setWarnings(newCount);
    setViolations(prev => [...prev, v]);
    onViolation(type, newCount);

    if (newCount >= MAX_WARNINGS) {
      onForfeited();
    }
  }, [onViolation, onForfeited]);

  const requestFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch (e) {
      console.warn("[proctoring] requestFullscreen failed:", e);
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!active) return;

    // ── Fullscreen exit ──────────────────────────────────────────────────
    const onFullscreenChange = () => {
      const inFS = !!document.fullscreenElement;
      setIsFullscreen(inFS);
      if (!inFS) recordViolation("fullscreen_exit");
    };

    // ── Tab/visibility switch ────────────────────────────────────────────
    const onVisibilityChange = () => {
      if (document.hidden) recordViolation("tab_switch");
    };

    // ── Window blur (Alt+Tab, OS switch) ────────────────────────────────
    let blurCooldown = false;
    const onBlur = () => {
      // Avoid double-counting with visibilitychange
      if (blurCooldown) return;
      blurCooldown = true;
      setTimeout(() => { blurCooldown = false; }, 1000);
      if (!document.hidden) recordViolation("window_blur");
    };

    // ── Paste detection ──────────────────────────────────────────────────
    const onBeforeInput = (e: Event) => {
      const ie = e as InputEvent;
      if (ie.inputType === "insertFromPaste" || ie.inputType === "insertFromPasteAsQuotation") {
        e.preventDefault();
        recordViolation("paste_attempt");
      }
    };

    // ── Right-click block ────────────────────────────────────────────────
    const onContextMenu = (e: Event) => { e.preventDefault(); };

    // ── Keyboard shortcut blocking ───────────────────────────────────────
    const onKeyDown = (e: KeyboardEvent) => {
      const block = (
        e.key === "F12" ||
        (e.ctrlKey && ["t", "w", "n", "p"].includes(e.key.toLowerCase())) ||
        (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(e.key.toLowerCase())) ||
        (e.altKey && e.key === "F4") ||
        (e.ctrlKey && e.key === "Tab")
      );
      if (block) e.preventDefault();
    };

    // ── DevTools width heuristic (every 3s) ──────────────────────────────
    const devToolsInterval = setInterval(() => {
      const widthDelta = window.outerWidth - window.innerWidth;
      const heightDelta = window.outerHeight - window.innerHeight;
      if (widthDelta > 160 || heightDelta > 200) {
        recordViolation("devtools_detected");
      }
    }, 3000);

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    document.addEventListener("beforeinput", onBeforeInput);
    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown, { capture: true });

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("beforeinput", onBeforeInput);
      document.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      clearInterval(devToolsInterval);
    };
  }, [active, recordViolation]);

  return { warnings, violations, isFullscreen, requestFullscreen, exitFullscreen };
}
