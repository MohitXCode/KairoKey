"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// ── Font catalogue ────────────────────────────────────────────────
export interface GoogleFont {
  name: string;
  category: "monospace" | "sans-serif" | "serif" | "display" | "handwriting";
}

export const ALL_GOOGLE_FONTS: GoogleFont[] = [
  // Monospace — great for typing / code
  { name: "JetBrains Mono",   category: "monospace" },
  { name: "Fira Code",        category: "monospace" },
  { name: "Source Code Pro",  category: "monospace" },
  { name: "Roboto Mono",      category: "monospace" },
  { name: "IBM Plex Mono",    category: "monospace" },
  { name: "Inconsolata",      category: "monospace" },
  { name: "Space Mono",       category: "monospace" },
  { name: "Courier Prime",    category: "monospace" },
  { name: "Anonymous Pro",    category: "monospace" },
  { name: "Cousine",          category: "monospace" },
  { name: "Share Tech Mono",  category: "monospace" },
  { name: "Noto Sans Mono",   category: "monospace" },
  { name: "Overpass Mono",    category: "monospace" },
  { name: "Ubuntu Mono",      category: "monospace" },
  // Sans-serif — clean and readable
  { name: "Inter",            category: "sans-serif" },
  { name: "Poppins",          category: "sans-serif" },
  { name: "Roboto",           category: "sans-serif" },
  { name: "Open Sans",        category: "sans-serif" },
  { name: "Lato",             category: "sans-serif" },
  { name: "Montserrat",       category: "sans-serif" },
  { name: "Nunito",           category: "sans-serif" },
  { name: "Raleway",          category: "sans-serif" },
  { name: "Ubuntu",           category: "sans-serif" },
  { name: "Work Sans",        category: "sans-serif" },
  { name: "DM Sans",          category: "sans-serif" },
  { name: "Outfit",           category: "sans-serif" },
  { name: "Plus Jakarta Sans",category: "sans-serif" },
  { name: "Lexend",           category: "sans-serif" },
  { name: "Manrope",          category: "sans-serif" },
  { name: "Sora",             category: "sans-serif" },
  { name: "Figtree",          category: "sans-serif" },
  { name: "Mulish",           category: "sans-serif" },
  { name: "Karla",            category: "sans-serif" },
  { name: "Jost",             category: "sans-serif" },
  { name: "Barlow",           category: "sans-serif" },
  { name: "Cabin",            category: "sans-serif" },
  { name: "Source Sans 3",    category: "sans-serif" },
  { name: "Noto Sans",        category: "sans-serif" },
  { name: "Titillium Web",    category: "sans-serif" },
  { name: "Quicksand",        category: "sans-serif" },
  { name: "Oxygen",           category: "sans-serif" },
  { name: "Rubik",            category: "sans-serif" },
  { name: "Josefin Sans",     category: "sans-serif" },
  { name: "Varela Round",     category: "sans-serif" },
  { name: "Exo 2",            category: "sans-serif" },
  { name: "Fira Sans",        category: "sans-serif" },
  { name: "Hind",             category: "sans-serif" },
  { name: "Mada",             category: "sans-serif" },
  { name: "Nunito Sans",      category: "sans-serif" },
  { name: "Assistant",        category: "sans-serif" },
  { name: "Dosis",            category: "sans-serif" },
  { name: "Comfortaa",        category: "sans-serif" },
  { name: "Signika",          category: "sans-serif" },
  { name: "Asap",             category: "sans-serif" },
  { name: "Arimo",            category: "sans-serif" },
  { name: "Overpass",         category: "sans-serif" },
  { name: "Questrial",        category: "sans-serif" },
  { name: "Yanone Kaffeesatz",category: "sans-serif" },
  { name: "Catamaran",        category: "sans-serif" },
  { name: "Heebo",            category: "sans-serif" },
  { name: "Prompt",           category: "sans-serif" },
  { name: "Zilla Slab",       category: "serif" },
  // Serif
  { name: "Playfair Display", category: "serif" },
  { name: "Merriweather",     category: "serif" },
  { name: "Lora",             category: "serif" },
  { name: "EB Garamond",      category: "serif" },
  { name: "Libre Baskerville",category: "serif" },
  { name: "Cormorant Garamond",category: "serif" },
  { name: "Crimson Text",     category: "serif" },
  { name: "Spectral",         category: "serif" },
  { name: "Noto Serif",       category: "serif" },
  { name: "Bitter",           category: "serif" },
  { name: "Arvo",             category: "serif" },
  { name: "PT Serif",         category: "serif" },
  { name: "Domine",           category: "serif" },
  // Display
  { name: "Bebas Neue",       category: "display" },
  { name: "Anton",            category: "display" },
  { name: "Righteous",        category: "display" },
  { name: "Boogaloo",         category: "display" },
  { name: "Lobster",          category: "display" },
  // Handwriting
  { name: "Dancing Script",   category: "handwriting" },
  { name: "Pacifico",         category: "handwriting" },
  { name: "Caveat",           category: "handwriting" },
  { name: "Patrick Hand",     category: "handwriting" },
];

export const SUGGESTED_FONT_NAMES = ["Inter", "Poppins", "JetBrains Mono"];

export function fontToCSSFamily(font: GoogleFont): string {
  return `'${font.name}', ${font.category}`;
}

export function fontNameToCSSFamily(name: string): string {
  const found = ALL_GOOGLE_FONTS.find((f) => f.name === name);
  return found ? fontToCSSFamily(found) : `'${name}', monospace`;
}

/** Injects a Google Fonts <link> for the given font name if not already loaded. */
export function loadGoogleFont(name: string) {
  if (typeof document === "undefined") return;
  const id = `gf-${name.replace(/\s+/g, "-").toLowerCase()}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}:wght@400;500;600&display=swap`;
  document.head.appendChild(link);
}

// ── FontPicker component ──────────────────────────────────────────
interface FontPickerProps {
  value: string;         // CSS font-family string
  onChange: (css: string) => void;
}

export function FontPicker({ value, onChange }: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Pre-load the 3 suggested fonts on mount
  useEffect(() => {
    SUGGESTED_FONT_NAMES.forEach(loadGoogleFont);
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Focus search input when panel opens
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 40);
  }, [open]);

  const currentName =
    ALL_GOOGLE_FONTS.find((f) => fontToCSSFamily(f) === value)?.name ??
    value.replace(/['",].*/, "").trim();

  const suggestedFonts = ALL_GOOGLE_FONTS.filter((f) =>
    SUGGESTED_FONT_NAMES.includes(f.name)
  );

  const filtered = search.trim()
    ? ALL_GOOGLE_FONTS.filter((f) =>
        f.name.toLowerCase().includes(search.toLowerCase())
      )
    : ALL_GOOGLE_FONTS;

  const selectFont = useCallback(
    (f: GoogleFont) => {
      loadGoogleFont(f.name);
      onChange(fontToCSSFamily(f));
      setOpen(false);
      setSearch("");
    },
    [onChange]
  );

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ fontFamily: value }}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-border bg-card text-foreground text-xs hover:border-foreground/40 transition-colors focus:outline-none focus:ring-1 focus:ring-ring min-w-[130px] justify-between"
        aria-label="Choose font"
        aria-expanded={open}
        id="board-font-trigger"
      >
        <span className="truncate">{currentName}</span>
        <ChevronDown
          size={11}
          className={cn("shrink-0 transition-transform duration-150", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          className="absolute z-50 bottom-full left-0 mb-1 w-60 rounded border border-border bg-card shadow-xl overflow-hidden animate-fade-up"
        >
          {/* Search */}
          <div className="p-2 border-b border-border">
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search fonts…"
              className="w-full px-2 py-1 rounded border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="max-h-60 overflow-y-auto overscroll-contain">
            {/* Suggested — shown only when not searching */}
            {!search.trim() && (
              <>
                <p className="px-3 pt-2 pb-0.5 text-[10px] eyebrow text-muted-foreground">
                  Suggested
                </p>
                {suggestedFonts.map((f) => {
                  const css = fontToCSSFamily(f);
                  return (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => selectFont(f)}
                      style={{ fontFamily: css }}
                      className={cn(
                        "w-full text-left px-3 py-1.5 text-xs hover:bg-accent transition-colors flex items-center justify-between",
                        value === css && "bg-accent"
                      )}
                    >
                      <span>{f.name}</span>
                      <span className="text-[10px] text-muted-foreground ml-2 shrink-0">
                        {f.category}
                      </span>
                    </button>
                  );
                })}
                <div className="mx-3 my-1 h-px bg-border" />
                <p className="px-3 pt-0.5 pb-0.5 text-[10px] eyebrow text-muted-foreground">
                  All Fonts
                </p>
              </>
            )}

            {/* Full list / search results */}
            {filtered.map((f) => {
              const css = fontToCSSFamily(f);
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => selectFont(f)}
                  onMouseEnter={() => loadGoogleFont(f.name)}
                  style={{ fontFamily: css }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-xs hover:bg-accent transition-colors flex items-center justify-between",
                    value === css && "bg-accent"
                  )}
                >
                  <span>{f.name}</span>
                  <span className="text-[10px] text-muted-foreground ml-2 shrink-0">
                    {f.category}
                  </span>
                </button>
              );
            })}

            {filtered.length === 0 && (
              <p className="px-3 py-3 text-xs text-muted-foreground">
                No fonts found for &ldquo;{search}&rdquo;
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
