"use client";

import { useEffect, useRef } from "react";

/**
 * IntersectionObserver-based scroll reveal.
 * Staggered delay capped at 120ms so nothing waits longer than ~2 items.
 * Respects prefers-reduced-motion (CSS handles the no-op).
 */
export function useScrollReveal(selector = ".reveal") {
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(selector);

    if (!elements.length) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            const delay = Number(el.dataset.revealDelay ?? 0);
            setTimeout(() => {
              el.classList.add("revealed");
            }, delay);
            observerRef.current?.unobserve(el);
          }
        });
      },
      {
        threshold: 0.05,          // fire as soon as 5% is visible (was 10%)
        rootMargin: "0px 0px -20px 0px", // trigger sooner (was -40px)
      }
    );

    elements.forEach((el, i) => {
      // Cap stagger at 120ms so element 10 doesn't wait 1s
      el.dataset.revealDelay = String(Math.min(i * 60, 120));
      observerRef.current?.observe(el);
    });

    return () => {
      observerRef.current?.disconnect();
    };
  }, [selector]);
}
