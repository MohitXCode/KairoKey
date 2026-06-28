/**
 * KairoKey Theme System
 *
 * Each theme is a set of CSS custom property overrides that are applied as
 * [data-theme="..."] on the <html> element. The base tokens are defined in
 * app/globals.css — these objects only need to list values that DIFFER from
 * the default-dark theme.
 *
 * All color values are in "H S% L%" format (Oklab-compatible HSL) to match
 * the CSS variable system already in use.
 */

import type { Theme } from "@/lib/supabase/types";

export type { Theme };

export interface ThemeDef {
  id: Theme;
  label: string;
  /** Preview swatch colors [bg, accent, text] */
  swatch: [string, string, string];
  /** CSS variable overrides — key is var name without "--" */
  vars: Record<string, string>;
}

// ── Theme definitions ──────────────────────────────────────────
export const THEMES: ThemeDef[] = [
  {
    id: "default-dark",
    label: "Dark",
    swatch: ["#0f0f0f", "#6366f1", "#e2e8f0"],
    vars: {}, // base — no overrides needed
  },
  {
    id: "default-light",
    label: "Light",
    swatch: ["#ffffff", "#6366f1", "#1a1a2e"],
    vars: {}, // handled by next-themes class strategy
  },
  {
    id: "dracula",
    label: "Dracula",
    swatch: ["#282a36", "#bd93f9", "#f8f8f2"],
    vars: {
      "background":        "231 15% 16%",   // #282a36
      "foreground":        "60 30% 96%",    // #f8f8f2
      "card":              "232 14% 21%",   // #44475a approx
      "card-foreground":   "60 30% 96%",
      "popover":           "232 14% 21%",
      "popover-foreground":"60 30% 96%",
      "primary":           "265 89% 78%",   // #bd93f9
      "primary-foreground":"231 15% 16%",
      "secondary":         "232 14% 31%",
      "secondary-foreground":"60 30% 96%",
      "muted":             "232 14% 25%",
      "muted-foreground":  "240 11% 65%",   // #6272a4
      "accent":            "191 97% 77%",   // #8be9fd
      "accent-foreground": "231 15% 16%",
      "border":            "232 14% 28%",
      "ring":              "265 89% 78%",
      "code-bg":           "231 15% 14%",
    },
  },
  {
    id: "nord",
    label: "Nord",
    swatch: ["#2e3440", "#88c0d0", "#eceff4"],
    vars: {
      "background":        "220 16% 22%",   // #2e3440
      "foreground":        "218 27% 94%",   // #eceff4
      "card":              "222 16% 28%",   // #3b4252
      "card-foreground":   "218 27% 94%",
      "popover":           "220 17% 32%",   // #434c5e
      "popover-foreground":"218 27% 94%",
      "primary":           "193 43% 67%",   // #88c0d0
      "primary-foreground":"220 16% 22%",
      "secondary":         "220 16% 36%",
      "secondary-foreground":"218 27% 94%",
      "muted":             "220 16% 32%",
      "muted-foreground":  "219 28% 68%",   // #8fbcbb approx
      "accent":            "178 22% 65%",   // #8fbcbb
      "accent-foreground": "220 16% 22%",
      "border":            "220 16% 32%",
      "ring":              "193 43% 67%",
      "code-bg":           "220 16% 19%",
    },
  },
  {
    id: "tokyo-night",
    label: "Tokyo Night",
    swatch: ["#1a1b26", "#7aa2f7", "#c0caf5"],
    vars: {
      "background":        "233 27% 12%",   // #1a1b26
      "foreground":        "228 57% 80%",   // #c0caf5
      "card":              "232 23% 18%",   // #24283b
      "card-foreground":   "228 57% 80%",
      "popover":           "232 23% 21%",
      "popover-foreground":"228 57% 80%",
      "primary":           "217 92% 76%",   // #7aa2f7
      "primary-foreground":"233 27% 12%",
      "secondary":         "232 23% 24%",
      "secondary-foreground":"228 57% 80%",
      "muted":             "232 23% 20%",
      "muted-foreground":  "231 21% 52%",   // #565f89
      "accent":            "267 84% 81%",   // #bb9af7
      "accent-foreground": "233 27% 12%",
      "border":            "232 23% 24%",
      "ring":              "217 92% 76%",
      "code-bg":           "233 27% 10%",
    },
  },
  {
    id: "monokai",
    label: "Monokai",
    swatch: ["#272822", "#f92672", "#f8f8f2"],
    vars: {
      "background":        "70 8% 15%",    // #272822
      "foreground":        "60 30% 96%",   // #f8f8f2
      "card":              "70 7% 19%",    // #3e3d32
      "card-foreground":   "60 30% 96%",
      "popover":           "70 7% 19%",
      "popover-foreground":"60 30% 96%",
      "primary":           "338 99% 58%",  // #f92672
      "primary-foreground":"70 8% 15%",
      "secondary":         "70 7% 24%",
      "secondary-foreground":"60 30% 96%",
      "muted":             "70 7% 22%",
      "muted-foreground":  "70 7% 55%",   // #75715e
      "accent":            "80 76% 53%",  // #a6e22e
      "accent-foreground": "70 8% 15%",
      "border":            "70 7% 24%",
      "ring":              "338 99% 58%",
      "code-bg":           "70 8% 12%",
    },
  },
];

export const THEME_MAP = Object.fromEntries(
  THEMES.map(t => [t.id, t])
) as Record<Theme, ThemeDef>;

// ── Apply theme to <html> ─────────────────────────────────────
export function applyTheme(themeId: Theme): void {
  if (typeof document === "undefined") return;

  const html = document.documentElement;
  const def  = THEME_MAP[themeId];
  if (!def) return;

  // Set data attribute for CSS targeting
  html.setAttribute("data-theme", themeId);

  // Apply CSS variable overrides
  for (const [key, value] of Object.entries(def.vars)) {
    html.style.setProperty(`--${key}`, value);
  }

  // For light theme: also trigger next-themes class
  if (themeId === "default-light") {
    html.classList.remove("dark");
  } else {
    html.classList.add("dark");
  }
}

// ── Persist theme choice ──────────────────────────────────────
export const THEME_LS_KEY = "kk-theme";

export function getStoredTheme(): Theme {
  if (typeof localStorage === "undefined") return "default-dark";
  return (localStorage.getItem(THEME_LS_KEY) as Theme) ?? "default-dark";
}

export function storeTheme(themeId: Theme): void {
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(THEME_LS_KEY, themeId);
  }
}
