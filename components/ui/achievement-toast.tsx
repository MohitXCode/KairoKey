"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface ToastProps {
  type: "pb" | "streak";
  message: string;
  subtext?: string;
  visible: boolean;
  onDismiss: () => void;
}

export function AchievementToast({ type, message, subtext, visible, onDismiss }: ToastProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(onDismiss, 4500);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [visible, onDismiss]);

  return (
    <div
      className={cn(
        "fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl border shadow-2xl",
        "transition-all duration-500 ease-out will-change-transform",
        type === "pb"
          ? "bg-amber-950/90 border-amber-500/40 text-amber-100 backdrop-blur-md"
          : "bg-orange-950/90 border-orange-500/40 text-orange-100 backdrop-blur-md",
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-4 pointer-events-none"
      )}
    >
      <div className="text-3xl leading-none select-none">
        {type === "pb" ? "🏆" : "🔥"}
      </div>
      <div className="flex flex-col">
        <span className="font-semibold text-sm leading-snug">{message}</span>
        {subtext && (
          <span className="text-xs opacity-70 mt-0.5">{subtext}</span>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="ml-2 opacity-50 hover:opacity-100 transition-opacity text-lg leading-none"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
