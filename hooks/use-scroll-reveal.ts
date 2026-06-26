"use client";

import { useEffect, useRef } from "react";

/**
 * IntersectionObserver-based scroll reveal.
 * Staggered 100ms delay per observed element.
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
        threshold: 0.1,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    elements.forEach((el, i) => {
      el.dataset.revealDelay = String(i * 100);
      observerRef.current?.observe(el);
    });

    return () => {
      observerRef.current?.disconnect();
    };
  }, [selector]);
}
