"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";
import { applyTheme, getStoredTheme } from "@/lib/themes";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  // Apply KairoKey custom theme (dracula, nord, etc.) as early as possible
  React.useEffect(() => {
    const stored = getStoredTheme();
    applyTheme(stored);
  }, []);

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
