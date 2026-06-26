"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface BorderGlowProps {
  children: React.ReactNode;
  className?: string;
  /** Intensity of the glow on hover (0–1). Default 1. */
  intensity?: number;
  /** Whether to track mouse position for directional glow */
  trackMouse?: boolean;
}

/**
 * BorderGlow — conic-mask proximity glow.
 * Used ONLY on mode-selector cards and dashboard stat cards.
 * Never on the typing surface or diagnostic status colors.
 */
export function BorderGlow({
  children,
  className,
  intensity = 1,
  trackMouse = true,
}: BorderGlowProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [glowStyle, setGlowStyle] = React.useState<React.CSSProperties>({});
  const [isHovered, setIsHovered] = React.useState(false);

  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!trackMouse || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const angle =
        Math.atan2(y - rect.height / 2, x - rect.width / 2) * (180 / Math.PI) +
        90;
      setGlowStyle({
        "--border-glow-angle": `${angle}deg`,
      } as React.CSSProperties);
    },
    [trackMouse]
  );

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={glowStyle}
      className={cn(
        "border-glow-container",
        "transition-all duration-300",
        className
      )}
      data-hovered={isHovered}
    >
      {children}
    </div>
  );
}
