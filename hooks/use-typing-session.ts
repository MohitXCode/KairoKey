"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { KeystrokeEngine, type SessionResult } from "@/lib/typing/keystroke-engine";
import type { TypingMode, Persona } from "@/lib/supabase/types";

export type TypingStatus = "idle" | "active" | "completed" | "error";

export interface TypingSessionState {
  status: TypingStatus;
  position: number;
  wpm: number;
  accuracy: number;
  result: SessionResult | null;
  /** True when the last keystroke at the current cursor position was wrong */
  cursorError: boolean;
}

interface UseTypingSessionOptions {
  passage: string;
  mode: TypingMode;
  persona?: Persona;
  onComplete?: (result: SessionResult) => void;
}

export function useTypingSession({
  passage,
  mode,
  persona = "coder",
  onComplete,
}: UseTypingSessionOptions) {
  const engineRef = useRef<KeystrokeEngine | null>(null);
  const statsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep a ref to current status so callbacks always see the latest value
  const statusRef = useRef<TypingStatus>("idle");

  const [state, setState] = useState<TypingSessionState>({
    status: "idle",
    position: 0,
    wpm: 0,
    accuracy: 100,
    result: null,
    cursorError: false,
  });

  // Real-time WPM/accuracy updates while typing
  const startStatsInterval = useCallback(() => {
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    statsIntervalRef.current = setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;
      setState((prev) => ({
        ...prev,
        wpm: Math.round(engine.currentWPM),
        accuracy: Math.round(engine.currentAccuracy),
        position: engine.currentPosition,
      }));
    }, 1000); // 1-second interval matches the per-second WPM bucket granularity
  }, []);

  const stopStatsInterval = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }
  }, []);

  // Initialize/reset engine when passage changes.
  // If the new passage is an EXTENSION of the current one, don't reset — just grow.
  useEffect(() => {
    if (!passage) return;
    const engine = engineRef.current;
    const currentPassage = engine?.passageText ?? "";

    if (engine && passage.startsWith(currentPassage) && passage.length > currentPassage.length) {
      // Extension — append only the new tail, preserve all session state
      engine.extendPassage(passage.slice(currentPassage.length));

      // Resume session if it completed at the chunk boundary
      setState((prev) => {
        if (prev.status === "completed") {
          statusRef.current = "active";
          return { ...prev, status: "active", result: null };
        }
        return prev;
      });
      // Restart the live stats ticker if it was stopped by the completion handler
      if (!statsIntervalRef.current) {
        startStatsInterval();
      }
      return;
    }

    // Full replacement — reset everything
    statusRef.current = "idle";
    engineRef.current = new KeystrokeEngine(passage);
    setState({
      status: "idle",
      position: 0,
      wpm: 0,
      accuracy: 100,
      result: null,
      cursorError: false,
    });

    return () => {
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    };
  }, [passage, startStatsInterval]);


  const handleKeyPress = useCallback(
    (key: string) => {
      const engine = engineRef.current;
      if (!engine || !passage) return;

      const currentStatus = statusRef.current;

      // Start engine on first keystroke
      if (currentStatus === "idle") {
        engine.start();
        statusRef.current = "active";
        // Push status immediately; WPM starts at 0 then climbs naturally
        setState((prev) => ({ ...prev, status: "active", wpm: 0 }));
        startStatsInterval();
      }

      // After resume from extension, status may have just become "active" via ref
      if (statusRef.current !== "active") return;

      if (key === "Backspace") {
        engine.processBackspace();
        setState((prev) => ({
          ...prev,
          position: engine.currentPosition,
          cursorError: false,
        }));
        return;
      }

      // Only process printable single characters
      if (key.length !== 1) return;

      const wasCorrect = engine.processKey(key);

      if (engine.isFinished) {
        stopStatsInterval();
        const result = engine.complete();
        statusRef.current = "completed";
        setState((prev) => ({
          ...prev,
          status: "completed",
          position: passage.length,
          wpm: Math.round(result.overallWpm),
          accuracy: Math.round(result.accuracy),
          result,
          cursorError: false,
        }));
        onComplete?.(result);
      } else {
        setState((prev) => ({
          ...prev,
          position: engine.currentPosition,
          cursorError: !wasCorrect,
        }));
      }
    },
    [passage, startStatsInterval, stopStatsInterval, onComplete]
  );

  const forceComplete = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || statusRef.current !== "active") return;
    stopStatsInterval();
    const result = engine.complete();
    statusRef.current = "completed";
    setState((prev) => ({
      ...prev,
      status: "completed",
      wpm: Math.round(result.overallWpm),
      accuracy: Math.round(result.accuracy),
      result,
    }));
    onComplete?.(result);
  }, [stopStatsInterval, onComplete]);

  const reset = useCallback(() => {
    stopStatsInterval();
    statusRef.current = "idle";
    if (passage) {
      engineRef.current = new KeystrokeEngine(passage);
    }
    setState({
      status: "idle",
      position: 0,
      wpm: 0,
      accuracy: 100,
      result: null,
      cursorError: false,
    });
  }, [passage, stopStatsInterval]);

  return {
    ...state,
    handleKeyPress,
    forceComplete,
    reset,
  };
}
