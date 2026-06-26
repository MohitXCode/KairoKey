"use client";

import React, { useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";

interface GhostCursorProps {
  /** The passage text being typed */
  passage: string;
  /** Current user position (character index) */
  userPosition: number;
  /** Replay data from the ghost session: [{c: char, t: relativeMs}] */
  replayData: Array<{ c: string; t: number }>;
  /** Whether the ghost replay is active */
  isActive: boolean;
}

/**
 * GhostCursor overlays a translucent cursor on the typing surface
 * that replays a past personal-best session at its recorded pace.
 * Uses requestAnimationFrame for smooth 60fps positioning.
 */
export function GhostCursor({
  passage,
  userPosition,
  replayData,
  isActive,
}: GhostCursorProps) {
  const ghostPositionRef = useRef(0);
  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const charSpansRef = useRef<Map<number, HTMLSpanElement>>(new Map());
  const cursorRef = useRef<HTMLDivElement>(null);

  // Register char span refs (called from parent via data-char-index attrs)
  // We use document.querySelectorAll as a simpler approach

  const updateGhostPosition = useCallback(
    (now: number) => {
      if (!isActive || !startTimeRef.current || !cursorRef.current) return;

      const elapsed = now - startTimeRef.current;

      // Find which character the ghost should be at based on elapsed time
      let ghostPos = 0;
      for (let i = 0; i < replayData.length; i++) {
        if (replayData[i].t <= elapsed) {
          ghostPos = i + 1;
        } else {
          break;
        }
      }

      ghostPositionRef.current = Math.min(ghostPos, passage.length);

      // Position the cursor element over the correct character span
      const charEl = document.querySelector(
        `[data-char-index="${ghostPositionRef.current}"]`
      ) as HTMLElement | null;

      if (charEl && cursorRef.current) {
        const parentEl = charEl.closest(".typing-surface");
        if (parentEl) {
          const parentRect = parentEl.getBoundingClientRect();
          const charRect = charEl.getBoundingClientRect();
          cursorRef.current.style.left = `${charRect.left - parentRect.left}px`;
          cursorRef.current.style.top = `${charRect.top - parentRect.top}px`;
          cursorRef.current.style.height = `${charRect.height}px`;
          cursorRef.current.style.opacity = "1";
        }
      }

      if (ghostPositionRef.current < passage.length) {
        rafRef.current = requestAnimationFrame(updateGhostPosition);
      }
    },
    [isActive, replayData, passage.length]
  );

  useEffect(() => {
    if (!isActive) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (cursorRef.current) cursorRef.current.style.opacity = "0";
      return;
    }

    startTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(updateGhostPosition);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isActive, updateGhostPosition]);

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={cn(
        "absolute pointer-events-none w-0.5 rounded-full transition-none",
        "opacity-0"
      )}
      style={{
        backgroundColor: "var(--ghost-cursor)",
        boxShadow: "0 0 6px var(--ghost-cursor)",
        zIndex: 10,
      }}
    />
  );
}
