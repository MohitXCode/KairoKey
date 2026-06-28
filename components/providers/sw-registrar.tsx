"use client";

import { useEffect } from "react";

/**
 * Registers the KairoKey service worker (/sw.js) once, client-side.
 * Must be rendered inside the root layout body.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW registration failed silently — app still works fine
      });
    }
  }, []);

  return null;
}
