"use client";

import { useEffect, useState } from "react";
import { WifiOff, X } from "lucide-react";
import { setupOfflineSync } from "@/lib/offline/session-queue";
import { cn } from "@/lib/utils";

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Initialize offline sync listener
    const cleanup = setupOfflineSync();

    // Set initial state
    setIsOffline(!navigator.onLine);

    const handleOffline = () => { setIsOffline(true); setDismissed(false); };
    const handleOnline = () => { setIsOffline(false); };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      cleanup();
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  if (!isOffline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed bottom-4 left-1/2 -translate-x-1/2 z-50",
        "flex items-center gap-3 px-4 py-3",
        "bg-card border border-border rounded shadow-md",
        "text-sm",
        "animate-fade-up"
      )}
    >
      <WifiOff size={14} className="text-muted-foreground shrink-0" aria-hidden />
      <span className="text-muted-foreground">
        You&apos;re offline — sessions are saved locally and will sync when reconnected.
      </span>
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss offline notice"
        className="ml-1 text-muted-foreground hover:text-foreground transition-colors"
      >
        <X size={13} />
      </button>
    </div>
  );
}
