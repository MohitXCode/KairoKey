"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const toggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const newTheme = resolvedTheme === "dark" ? "light" : "dark";

    // View Transition API — circular ripple from click point
    if (
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setTheme(newTheme);
      return;
    }

    const { clientX: x, clientY: y } = e;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      setTheme(newTheme);
    });

    await transition.ready;

    const clipPath = [
      `circle(0px at ${x}px ${y}px)`,
      `circle(${radius}px at ${x}px ${y}px)`,
    ];

    document.documentElement.animate(
      { clipPath },
      {
        duration: 400,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  };

  if (!mounted) {
    return (
      <div
        className={cn(
          "w-9 h-9 rounded-full border border-border",
          className
        )}
      />
    );
  }

  return (
    <button
      ref={buttonRef}
      onClick={toggle}
      aria-label={
        resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      }
      className={cn(
        "relative inline-flex items-center justify-center",
        "w-9 h-9 rounded-full",
        "border border-border",
        "text-muted-foreground hover:text-foreground",
        "hover:bg-accent",
        "transition-colors duration-200",
        "focus-ring",
        "cursor-pointer",
        className
      )}
    >
      <Sun
        size={15}
        className="absolute transition-all duration-300 rotate-0 scale-100 dark:-rotate-90 dark:scale-0"
        aria-hidden
      />
      <Moon
        size={15}
        className="absolute transition-all duration-300 rotate-90 scale-0 dark:rotate-0 dark:scale-100"
        aria-hidden
      />
    </button>
  );
}
