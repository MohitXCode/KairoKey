"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import { RotateCcw, Loader2, Volume2, VolumeX, Info, Timer, Clock, Palette, ChevronDown, ChevronUp } from "lucide-react";
import * as Select from "@radix-ui/react-select";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTypingSession } from "@/hooks/use-typing-session";
import { SessionResultPanel } from "@/components/session/session-result-panel";
import type { SessionResult } from "@/lib/typing/keystroke-engine";
import type { TypingMode } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { FontPicker, fontNameToCSSFamily, loadGoogleFont } from "@/components/typing/font-picker";
import { AchievementToast } from "@/components/ui/achievement-toast";

interface TypingInterfaceProps {
  mode: string;
  topic?: string;
  language?: string;
}

type LoadState = "idle" | "loading" | "ready" | "error";

// Time preset options (in seconds). null = passage-completion (original behavior).
const TIME_PRESETS = [
  { label: "1 min",  seconds: 60 },
  { label: "3 min",  seconds: 180 },
  { label: "5 min",  seconds: 300 },
  { label: "Custom", seconds: null },
] as const;

// Difficulty presets
const DIFFICULTY_PRESETS = [
  {
    value: "beginner" as const,
    label: "Easy",
    description: "Simple functions, minimal special chars",
    color: "text-emerald-500",
  },
  {
    value: "intermediate" as const,
    label: "Medium",
    description: "Classes, decorators, type hints",
    color: "text-amber-500",
  },
  {
    value: "advanced" as const,
    label: "Hard",
    description: "Dense syntax: **kwargs, f-strings, regex, nested comprehensions",
    color: "text-rose-500",
  },
] as const;

// Font options for the board live in font-picker.tsx
const DEFAULT_FONT_CSS = fontNameToCSSFamily("JetBrains Mono");

// Code language options shown in the idle toolbar (code mode only)
const CODE_LANGUAGES = [
  { value: "javascript", label: "JS/TS" },
  { value: "python",     label: "Python" },
  { value: "go",         label: "Go" },
  { value: "java",       label: "Java" },
  { value: "rust",       label: "Rust" },
  { value: "bash",       label: "Bash" },
  { value: "sql",        label: "SQL" },
  { value: "cpp",        label: "C++" },
] as const;

// Code sub-category options shown in the idle toolbar (code mode only)
const CODE_SUB_CATEGORY_OPTIONS = [
  { value: "random",           label: "Random",      description: "Mix of all types" },
  { value: "function_snippet", label: "Functions",   description: "Helpers, classes, utilities (10-25 lines)" },
  { value: "terminal_commands",label: "Terminal",    description: "git, npm, shell one-liners" },
  { value: "config_data",      label: "Config",      description: "JSON/YAML/env config blocks" },
  { value: "inline_comments",  label: "Comments",    description: "JSDoc / docstring-heavy code" },
  { value: "dsa_solution",     label: "DSA",         description: "LeetCode-style solution functions" },
] as const;

// Streaming mode kicks in for sessions > 60 seconds
const STREAMING_THRESHOLD_SECONDS = 60;

// Target ~80 words per chunk (≈ 10 lines of average text)
const CHUNK_WORDS = 80;

// Trigger next chunk fetch when user has typed this fraction of current text
const PREFETCH_AT_FRACTION = 0.8; // = "line 8 of 10"

// ── Voice narration — position-driven, chunk-based ───────────

/** Words spoken per TTS burst */
const NARR_CHUNK = 3;

/** How many chars behind the narration head the cursor can be before we stop */
const NARR_MAX_BEHIND = 15;

/**
 * Build word chunks from a passage, each with the char position of its last character.
 * This lets us trigger the next chunk when the cursor reaches that position.
 */
function buildChunks(text: string): Array<{ phrase: string; triggerPos: number }> {
  const chunks: Array<{ phrase: string; triggerPos: number }> = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  const words: Array<{ w: string; end: number }> = [];
  while ((m = re.exec(text)) !== null) {
    words.push({ w: m[0], end: m.index + m[0].length });
  }
  for (let i = 0; i < words.length; i += NARR_CHUNK) {
    const slice = words.slice(i, i + NARR_CHUNK);
    chunks.push({
      phrase: slice.map(x => x.w).join(" "),
      // trigger next chunk when cursor reaches end of the PREVIOUS chunk's last word
      triggerPos: i === 0 ? 0 : words[i - 1].end,
    });
  }
  return chunks;
}

/**
 * Priority list for a calm female English voice.
 * The browser picks from available system voices — we prefer the ones that sound
 * most natural and human. "Google US English Female" is the best on Chrome/Android.
 */
const FEMALE_VOICE_PRIORITY = [
  "Google US English Female",
  "Microsoft Zira - English (United States)",
  "Microsoft Zira Desktop - English (United States)",
  "Samantha",          // macOS
  "Karen",             // macOS Australian
  "Victoria",          // macOS UK
  "Moira",             // macOS Irish
  "Tessa",             // macOS South African
  "Google UK English Female",
  "Google Australian English",
];

function pickFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  for (const name of FEMALE_VOICE_PRIORITY) {
    const v = voices.find(v => v.name === name || v.name.startsWith(name));
    if (v) return v;
  }
  // Fallback: first English voice
  return voices.find(v => v.lang.startsWith("en"));
}

/**
 * useVoiceNarration
 *
 * Chunk-based narration that stays in sync with the user's cursor position:
 * - Speaks the next 4-word chunk when the cursor reaches the previous chunk's end
 * - Stops speaking if the cursor falls > NARR_MAX_BEHIND chars behind the narration head
 * - Automatically resumes when the cursor catches up
 * - Uses the best available calm female English voice
 */
function useVoiceNarration(
  text: string,
  enabled: boolean,
  position: number,
  status: string,
) {
  const [supported] = useState(
    typeof window !== "undefined" && "speechSynthesis" in window
  );
  const [rate, setRate]     = useState(0.9);
  const [speaking, setSpeaking] = useState(false);

  const voiceRef     = useRef<SpeechSynthesisVoice | undefined>(undefined);
  const chunksRef    = useRef<ReturnType<typeof buildChunks>>([]);
  const nextIdxRef   = useRef(0);   // next chunk to speak
  const waitingRef   = useRef(false); // true = paused, waiting for cursor to catch up
  const busyRef      = useRef(false); // true = TTS is currently speaking

  // Load voices (Chrome loads them async)
  useEffect(() => {
    if (!supported) return;
    const load = () => {
      voiceRef.current = pickFemaleVoice(window.speechSynthesis.getVoices());
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, [supported]);

  // Rebuild chunks when passage changes
  useEffect(() => {
    chunksRef.current = buildChunks(text);
    nextIdxRef.current = 0;
    waitingRef.current = false;
    busyRef.current    = false;
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [text, supported]);

  /** Speak one chunk at the given index */
  const speakChunk = useCallback((idx: number) => {
    if (!supported) return;
    const chunk = chunksRef.current[idx];
    if (!chunk) return;

    const utt = new SpeechSynthesisUtterance(chunk.phrase);
    utt.rate  = rate;
    utt.pitch = 1.1;  // slightly higher = calmer, more feminine tone
    utt.lang  = "en-US";
    if (voiceRef.current) utt.voice = voiceRef.current;

    utt.onstart = () => { setSpeaking(true); busyRef.current = true; };
    utt.onend   = () => {
      busyRef.current = false;
      setSpeaking(false);
      // After this chunk ends, the position-tracking effect will fire the next one
    };
    utt.onerror = () => { busyRef.current = false; setSpeaking(false); };

    window.speechSynthesis.speak(utt);
  }, [rate, supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    busyRef.current  = false;
    setSpeaking(false);
  }, [supported]);

  // ── Core: watch cursor position and drive narration ──────────
  useEffect(() => {
    if (!enabled || !text || status !== "active" || !supported) return;

    const chunks = chunksRef.current;
    if (!chunks.length) return;

    const idx = nextIdxRef.current;
    if (idx >= chunks.length) return; // passage finished

    const chunk = chunks[idx];

    // How far ahead of cursor is the narration head?
    const narrationHead = idx > 0 ? chunks[idx - 1].triggerPos : 0;
    const behind = narrationHead - position;

    if (behind > NARR_MAX_BEHIND) {
      // User fell too far behind → stop and wait
      if (!waitingRef.current) {
        window.speechSynthesis.cancel();
        busyRef.current  = false;
        setSpeaking(false);
        waitingRef.current = true;
      }
      return;
    }

    // User is close enough and we're not busy speaking → fire next chunk
    if (!busyRef.current && position >= chunk.triggerPos) {
      waitingRef.current = false;
      nextIdxRef.current = idx + 1;
      speakChunk(idx);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, speaking, enabled, text, status, supported, speakChunk]);

  // Stop when narration toggled off
  useEffect(() => {
    if (!enabled) {
      stop();
      nextIdxRef.current = 0;
      waitingRef.current = false;
    }
  }, [enabled, stop]);

  // Cleanup on unmount
  useEffect(() => () => { stop(); }, [stop]);

  const restart = useCallback(() => {
    stop();
    nextIdxRef.current = 0;
    waitingRef.current = false;
  }, [stop]);

  return { supported, speaking, speak: restart, stop, rate, setRate };
}

// ── Random topic list ────────────────────────────────────────
const RANDOM_TOPICS = [
  "Black holes and space-time", "The history of the internet", "How vaccines work",
  "Climate change explained", "Ancient Roman engineering", "The psychology of habits",
  "Quantum computing basics", "The French Revolution", "Ocean biodiversity",
  "Machine learning fundamentals", "The Renaissance era", "Plate tectonics",
  "The human immune system", "Cryptocurrency and blockchain", "Ancient Greek philosophy",
  "The Industrial Revolution", "DNA and genetics", "Artificial intelligence ethics",
  "The solar system", "World War II causes", "Mindfulness and meditation",
  "The Amazon rainforest", "How airplanes fly", "The Roman Empire decline",
  "Neural networks explained", "The Cold War", "Photosynthesis and plants",
  "The history of music", "Relativity theory", "The human brain",
  "Evolution and natural selection", "The Silk Road", "Nuclear energy",
  "Stoicism philosophy", "The Crusades", "Antibiotics and bacteria",
  "The Big Bang theory", "Japanese culture", "Economics and markets",
  "The history of chess",
] as const;

const QUICK_TOPICS = [
  "Space & cosmos", "Human history", "Science & biology",
  "Technology & AI", "Philosophy", "Nature & climate", "Mathematics",
] as const;

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Countdown display helper ──────────────────────────────────
function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ── Fetch a single corpus chunk ───────────────────────────────
type Difficulty = "beginner" | "intermediate" | "advanced";

async function fetchChunk(
  typingMode: string,
  topic: string | undefined,
  language: string | undefined,
  durationSeconds: number | null,
  isFirstChunk: boolean,
  difficulty: Difficulty = "intermediate",
  subCategory?: string,
): Promise<{ text: string; offline?: boolean; quoteAttribution?: { author: string; source?: string | null } }> {
  // ── Quote mode ───────────────────────────────────────────
  if (typingMode === "quote") {
    const res = await fetch("/api/quote-corpus");
    if (!res.ok) throw new Error("Quote fetch failed");
    const data = await res.json() as { text: string; author: string; source?: string | null };
    return {
      text: data.text,
      quoteAttribution: { author: data.author, source: data.source },
    };
  }
  if (typingMode === "topic" && topic) {
    const res = await fetch("/api/topic-corpus", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, difficulty }),
    });
    if (!res.ok) throw new Error("Topic fetch failed");
    const data = await res.json() as { text: string; sources?: unknown[] };
    return { text: data.text };
  }

  const apiMode =
    typingMode === "topic" || typingMode === "interview" ||
    typingMode === "compose"
      ? "casual"
      : typingMode;

  // Streaming chunks always request exactly CHUNK_WORDS words — never send
  // durationSeconds here or the API will scale up and generate too much.
  // durationSeconds is only used for non-streaming (single-passage) sessions.
  const body: Record<string, unknown> = {
    mode: apiMode,
    language: language ?? "javascript",
    chunkWords: CHUNK_WORDS,   // ← always 80 words, regardless of timeLimit
    difficulty,
    ...(subCategory ? { subCategory } : {}),
  };

  const res = await fetch("/api/generate-corpus", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Corpus fetch failed");
  const data = await res.json() as { text: string; source?: string };
  return { text: data.text, offline: data.source === "fallback" };
}

// ── Tooltip helper ───────────────────────────────────────────
function Tip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Tooltip.Root delayDuration={400}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="bottom"
          sideOffset={6}
          className="z-50 max-w-[220px] rounded-md border border-border bg-popover px-2.5 py-1.5 text-[11px] font-mono text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95"
        >
          {label}
          <Tooltip.Arrow className="fill-border" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

// ── Passage text sanitizer (prose) ─────────────────────────
// Removes newlines, tabs, leading per-line spaces, and collapses runs
// of whitespace into a single space so the board renders cleanly.
function cleanPassageText(raw: string): string {
  return raw
    .replace(/\r?\n/g, " ")   // newlines → space
    .replace(/\t/g, " ")      // tabs → space
    .replace(/ {2,}/g, " ")   // multiple spaces → single
    .trim();
}

// ── Code passage sanitizer ───────────────────────────────────
// Strips markdown fences and trailing whitespace per line but
// PRESERVES newlines and indentation so code renders correctly.
function cleanCodeText(raw: string): string {
  return raw
    .replace(/^```[\w]*\r?\n?/m, "")   // strip opening fence ```python etc.
    .replace(/```\s*$/m, "")            // strip closing fence
    .replace(/\r\n/g, "\n")             // normalise CRLF → LF
    .replace(/[ \t]+$/gm, "")          // strip trailing spaces per line
    .replace(/\n{3,}/g, "\n\n")        // collapse 3+ blank lines to 2
    .trim();
}

// ── Main component ─────────────────────────────────────────────
export function TypingInterface({ mode, topic, language }: TypingInterfaceProps) {
  // ── Streaming passage (grows as chunks arrive) ───────────────
  // passage is the single accumulated string fed to useTypingSession.
  // Thanks to the hook's extension detection, appending never resets state.
  const [passage, setPassage] = useState("");
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [isStreaming, setIsStreaming] = useState(false); // true when > 1 min mode
  const [isFetchingChunk, setIsFetchingChunk] = useState(false);
  // Fake-progress for loading state — psychological: fast start, eases to 90%, snaps to 100%
  const [fakeProgress, setFakeProgress] = useState(0);

  // Track which "length boundary" we last triggered a prefetch at
  // so we only fetch once per trigger window
  const lastPrefetchLengthRef = useRef(0);
  const chunkCountRef = useRef(0);

  // ── Sources (topic mode) ─────────────────────────────────────
  const [sources, setSources] = useState<Array<{ title: string; url: string }>>([]);
  const [isOffline, setIsOffline] = useState(false);

  // ── Topic picker (topic mode) ─────────────────────────────────
  const [activeTopic, setActiveTopic] = useState(topic ?? "");
  const [topicInput, setTopicInput]   = useState(topic ?? "");
  const [showTopicPicker, setShowTopicPicker] = useState(
    mode === "topic" && !topic
  );

  // ── Achievement toasts (PB + streak) ─────────────────────────
  const [pbToast, setPbToast] = useState({ visible: false, wpm: 0, mode: "" });
  const [streakToast, setStreakToast] = useState({ visible: false, streak: 0 });

  // ── Quote attribution ──────────────────────────────────────────
  const [quoteAttribution, setQuoteAttribution] = useState<{ author: string; source?: string | null } | null>(null);

  // ── Custom text mode ──────────────────────────────────────────
  const [userCustomText, setUserCustomText] = useState("");
  const [customTextReady, setCustomTextReady] = useState(false);

  // On mount: if mode=custom and localStorage has a drill text, pre-fill it
  useEffect(() => {
    if (typingMode !== "custom") return;
    try {
      const saved = localStorage.getItem("kk-custom-text");
      if (saved) {
        setUserCustomText(saved);
        localStorage.removeItem("kk-custom-text");
      }
    } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Voice ────────────────────────────────────────────────────
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Board appearance (white + black by default, overrides dark/light mode) ──
  const [boardBg, setBoardBg] = useState("#ffffff");
  const [boardText, setBoardText] = useState("#000000");
  const [fontSize, setFontSize] = useState(21);
  const [boardHeight, setBoardHeight] = useState(320);
  const [fontFamily, setFontFamily] = useState<string>(DEFAULT_FONT_CSS);
  const [showBoardSettings, setShowBoardSettings] = useState(false);

  // ── Difficulty ─────────────────────────────────────────────────
  const [difficulty, setDifficulty] = useState<Difficulty>("intermediate");

  // ── Code language + sub-category (code mode only) ─────────────────
  const [codeLang, setCodeLang] = useState(language ?? "javascript");
  const [codeSubCategory, setCodeSubCategory] = useState<string>("random");

  // ── Fake progress bar — drives during loading, snaps on ready ──
  useEffect(() => {
    if (loadState === "loading") {
      setFakeProgress(3); // immediate small jump
      const id = setInterval(() => {
        setFakeProgress(prev => {
          if (prev >= 90) return prev;  // plateau — wait for real data
          const inc = Math.max(0.4, (90 - prev) * 0.045); // eased: fast then slow
          return Math.min(90, prev + inc);
        });
      }, 80);
      return () => clearInterval(id);
    } else if (loadState === "ready") {
      setFakeProgress(100);           // snap to 100% on arrival
    } else {
      setFakeProgress(0);             // reset on idle / error
    }
  }, [loadState]);

  // ── Persist board prefs to localStorage ──────────────────────
  useEffect(() => {
    const saved = localStorage.getItem("kk-board-prefs");
    if (saved) {
      try {
        const p = JSON.parse(saved);
        if (p.boardBg)     setBoardBg(p.boardBg);
        if (p.boardText)   setBoardText(p.boardText);
        if (p.fontSize)    setFontSize(p.fontSize);
        if (p.boardHeight) setBoardHeight(p.boardHeight);
        if (p.fontFamily) {
          setFontFamily(p.fontFamily as string);
          // Extract the name and pre-load the stylesheet
          const name = (p.fontFamily as string).replace(/^'([^']+)'.*/, "$1");
          loadGoogleFont(name);
        }
      } catch { /* ignore */ }
    }
    const savedDifficulty = localStorage.getItem("kk-difficulty");
    if (savedDifficulty) setDifficulty(savedDifficulty as Difficulty);
    const savedLang = localStorage.getItem("kk-code-lang");
    if (savedLang) setCodeLang(savedLang);
    const savedSubCat = localStorage.getItem("kk-code-subcategory");
    if (savedSubCat) setCodeSubCategory(savedSubCat);
  }, []);

  useEffect(() => {
    localStorage.setItem("kk-board-prefs", JSON.stringify({ boardBg, boardText, fontSize, boardHeight, fontFamily }));
    localStorage.setItem("kk-difficulty", difficulty);
    localStorage.setItem("kk-code-lang", codeLang);
    localStorage.setItem("kk-code-subcategory", codeSubCategory);
  }, [boardBg, boardText, fontSize, boardHeight, fontFamily, difficulty, codeLang, codeSubCategory]);

  // ── Time state ───────────────────────────────────────────────
  const [timeLimit, setTimeLimit] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [customMinutes, setCustomMinutes] = useState("2");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const typingMode = (
    ["code", "academic", "casual", "syntax", "custom", "topic", "interview", "compose", "quote", "lesson"].includes(mode)
      ? mode
      : "code"
  ) as TypingMode;

  // Quote, custom, and lesson modes never stream — they use a single fixed passage
  const useStreamingMode = timeLimit !== null && timeLimit > STREAMING_THRESHOLD_SECONDS
    && typingMode !== "quote" && typingMode !== "custom" && typingMode !== "lesson";

  // ── Append a new chunk to the passage ───────────────────────
  const appendChunk = useCallback(async (isFirst = false) => {
    // Quote, custom, and lesson modes don't stream additional chunks
    if (typingMode === "quote" || typingMode === "custom" || typingMode === "lesson") return;
    if (isFetchingChunk) return;
    setIsFetchingChunk(true);
    try {
      const subCat = typingMode === "code" && codeSubCategory !== "random" ? codeSubCategory : undefined;
      const { text, offline } = await fetchChunk(typingMode, activeTopic || undefined, codeLang, timeLimit, isFirst, difficulty, subCat);
      // Code keeps newlines/indentation; prose collapses to a single line
      const isCode = typingMode === "code";
      const clean = isCode ? cleanCodeText(text) : cleanPassageText(text);
      const separator = isCode ? "\n" : " ";
      setPassage((prev) => (prev ? prev.trimEnd() + separator + clean : clean));
      if (offline) setIsOffline(true);
      chunkCountRef.current++;
    } catch {
      if (isFirst) setLoadState("error");
      // Subsequent chunk failures are silent — user still has remaining text
    } finally {
      setIsFetchingChunk(false);
    }
  }, [isFetchingChunk, typingMode, activeTopic, codeLang, timeLimit, difficulty, codeSubCategory]);


  // ── Initial load ─────────────────────────────────────────────
  const loadInitial = useCallback(async () => {
    // For topic mode, require an activeTopic before fetching
    if (typingMode === "topic" && !activeTopic) return;

    // ── Custom text mode: bypass AI fetch ────────────────────────
    if (typingMode === "custom" && customTextReady && userCustomText.trim()) {
      setLoadState("loading");
      setPassage("");
      setIsOffline(false);
      setSources([]);
      setIsStreaming(false);
      chunkCountRef.current = 1;
      lastPrefetchLengthRef.current = 0;
      const clean = cleanPassageText(userCustomText.trim());
      setPassage(clean);
      setLoadState("ready");
      return;
    }
    // Custom mode but no text submitted yet — wait for user to paste
    if (typingMode === "custom" && !customTextReady) return;

    setLoadState("loading");
    setPassage("");
    chunkCountRef.current = 0;
    lastPrefetchLengthRef.current = 0;
    setIsOffline(false);
    setSources([]);

    const willStream = timeLimit !== null && timeLimit > STREAMING_THRESHOLD_SECONDS;
    setIsStreaming(willStream);

    try {
      const subCat = typingMode === "code" && codeSubCategory !== "random" ? codeSubCategory : undefined;
      const { text, offline, quoteAttribution } = await fetchChunk(typingMode, activeTopic || undefined, codeLang, timeLimit, true, difficulty, subCat);
      // Same sanitizer as appendChunk — code keeps newlines, prose collapses them
      // Quote mode: always clean as prose (single-line)
      const clean = typingMode === "code" ? cleanCodeText(text) : cleanPassageText(text);
      setPassage(clean);
      if (offline) setIsOffline(true);
      if (quoteAttribution) setQuoteAttribution(quoteAttribution);
      chunkCountRef.current = 1;
      setLoadState("ready");
    } catch {
      setLoadState("error");
    }
  }, [typingMode, activeTopic, codeLang, timeLimit, difficulty, codeSubCategory, customTextReady, userCustomText]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // ── Typing session hook ──────────────────────────────────────
  const { status, position, wpm, accuracy, result, handleKeyPress, forceComplete, reset, cursorError } =
    useTypingSession({
      passage,
      mode: typingMode,
      onComplete: async (res: SessionResult) => {
        // In streaming mode, this fires when a chunk ends — NOT the real session end.
        // The real end is handled by the timeLeft===0 effect below.
        // Only act here for non-streaming sessions.
        if (useStreamingMode) return;
        if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
        fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: typingMode,
            wpm: res.wpm,
            accuracy: res.accuracy,
            duration_ms: res.durationMs,
            char_count: res.charCount,
            keystroke_log: res.keystrokeLog,
            category_latency: res.categoryLatency,
            finger_latency: res.fingerLatency,
            topic,
          }),
        }).then(r => r.json()).then((data) => {
          if (data.isNewPB) {
            setPbToast({ visible: true, wpm: data.newPBWpm, mode: typingMode });
          }
          if (data.streak >= 2) {
            setStreakToast({ visible: true, streak: data.streak });
          }
        }).catch(() => {});
      },
    });

  // ── Streaming prefetch trigger ───────────────────────────────
  // When position crosses 80% of current passage length, fetch next chunk
  useEffect(() => {
    if (!useStreamingMode) return;
    if (status !== "active") return;
    if (!passage || passage.length === 0) return;
    if (isFetchingChunk) return;

    const triggerAt = Math.floor(passage.length * PREFETCH_AT_FRACTION);

    // Only fire once per passage-length boundary
    if (position >= triggerAt && lastPrefetchLengthRef.current < passage.length) {
      lastPrefetchLengthRef.current = passage.length;
      appendChunk(false);
    }
  }, [position, passage, useStreamingMode, status, isFetchingChunk, appendChunk]);

  // ── Start countdown when typing begins ──────────────────────
  const prevStatusRef = useRef(status);
  useEffect(() => {
    const wasIdle = prevStatusRef.current === "idle";
    prevStatusRef.current = status;

    if (wasIdle && status === "active" && timeLimit !== null) {
      setTimeLeft(timeLimit);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(timerRef.current!);
            timerRef.current = null;
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  }, [status, timeLimit]);

  // ── Force complete when timeLeft hits 0 ─────────────────────
  const sessionSavedRef = useRef(false);
  useEffect(() => {
    if (timeLeft !== 0 || status !== "active") return;
    forceComplete();
  }, [timeLeft, status, forceComplete]);

  // ── Save streaming session when timer ends ───────────────────
  useEffect(() => {
    if (!useStreamingMode) return;
    if (timeLeft !== 0) return;
    if (status !== "completed") return;
    if (sessionSavedRef.current) return;
    if (!result) return;
    sessionSavedRef.current = true;

    fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: typingMode,
        wpm: result.wpm,
        accuracy: result.accuracy,
        duration_ms: result.durationMs,
        char_count: result.charCount,
        keystroke_log: result.keystrokeLog,
        category_latency: result.categoryLatency,
        finger_latency: result.fingerLatency,
        topic,
      }),
    }).then(r => r.json()).then((data) => {
      if (data.isNewPB) {
        setPbToast({ visible: true, wpm: data.newPBWpm, mode: typingMode });
      }
      if (data.streak >= 2) {
        setStreakToast({ visible: true, streak: data.streak });
      }
    }).catch(() => {});
  }, [useStreamingMode, timeLeft, status, result, typingMode, topic]);

  // ── Cleanup timer on unmount ─────────────────────────────────
  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // ── Keyboard capture ────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Allow keystrokes from the typing surface's own hidden input,
      // but block them from any real form field the user is editing.
      const isTypingSurface =
        target === inputRef.current || target === containerRef.current;
      if (!isTypingSurface) {
        if (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable
        ) return;
      }

      if (status === "completed") return;
      if (loadState !== "ready") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab") { e.preventDefault(); return; }
      if (e.key === "Escape") return;
      e.preventDefault();

      // ── Play sound ───────────────────────────────────────────
      // Play after handleKeyPress so cursorError is updated first
      const key = e.key === "Enter" ? "\n" : e.key;
      handleKeyPress(key);
      // We play sound for all printable chars + backspace
      if (key.length === 1 || key === "Backspace") {
        playSound(cursorError && key !== "Backspace");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, loadState, handleKeyPress, playSound, cursorError]);

  useEffect(() => { containerRef.current?.focus(); }, [loadState]);

  // ── Scroll cursor into view on each keystroke ─────────────────
  useEffect(() => {
    if (status !== "active") return;
    const cursor = containerRef.current?.querySelector(".char-cursor");
    // "instant" avoids micro-jitter that "smooth" causes on space keystroke
    cursor?.scrollIntoView({ block: "nearest", behavior: "instant" as ScrollBehavior });
  }, [position, status]);

  // ── Voice ────────────────────────────────────────────────────
  const { supported: voiceSupported, speaking, speak, stop, rate, setRate } =
    useVoiceNarration(passage, voiceEnabled, position, status);

  // ── Passage rendering ────────────────────────────────────────
  // Group chars into words. Each word is wrapped in an inline-block <span>
  // so the browser treats the whole word as an atomic unit — this prevents
  // characters from being split across lines mid-word.
  const renderedChars = useMemo(() => {
    if (!passage) return null;

    // Tokenise: words vs whitespace/newlines
    type Token = { chars: string[]; start: number; isSpace: boolean };
    const tokens: Token[] = [];
    let i = 0;
    while (i < passage.length) {
      const ch = passage[i];
      if (ch === " " || ch === "\n") {
        tokens.push({ chars: [ch], start: i, isSpace: true });
        i++;
      } else {
        const start = i;
        const wordChars: string[] = [];
        while (i < passage.length && passage[i] !== " " && passage[i] !== "\n") {
          wordChars.push(passage[i]);
          i++;
        }
        tokens.push({ chars: wordChars, start, isSpace: false });
      }
    }

    return tokens.map((token) => {
      const charSpans = token.chars.map((char, j) => {
        const gi = token.start + j; // global index
        let state: "correct" | "error" | "cursor" | "pending" = "pending";
        if (gi < position)        state = "correct";
        else if (gi === position) state = cursorError ? "error" : "cursor";

        const isNewline = char === "\n";
        return (
          <span
            key={gi}
            className={cn(
              "relative",
              state === "correct" && "char-correct",
              state === "error"   && "char-error",
              state === "pending" && "char-pending",
              state === "cursor"  && "char-cursor",
              isNewline           && "block",
            )}
            aria-hidden
          >
            {isNewline ? "\n" : char === " " ? "\u00A0" : char}
          </span>
        );
      });

      // Spaces / newlines: plain inline (natural break opportunity)
      if (token.isSpace) return charSpans;

      // Words: inline-block so the browser never breaks them mid-character
      return (
        <span key={token.start} className="inline-block">
          {charSpans}
        </span>
      );
    });
  }, [passage, position, cursorError]);

  // ── Progress through current streaming chunk ─────────────────
  const chunkProgress = useStreamingMode && passage.length > 0
    ? Math.min(100, Math.round((position / passage.length) * 100))
    : null;

  // ── Topic submit ──────────────────────────────────────────────
  const handleTopicSubmit = useCallback(() => {
    const t = topicInput.trim();
    if (!t) return;
    setActiveTopic(t);
    setShowTopicPicker(false);
  }, [topicInput]);

  const handleChangeTopic = useCallback(() => {
    setShowTopicPicker(true);
    setTopicInput(activeTopic);
  }, [activeTopic]);

  // ── Reset ─────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setTimeLeft(null);
    setSources([]);
    setIsOffline(false);
    sessionSavedRef.current = false;
    // For custom mode, let user paste fresh text on reset
    if (typingMode === "custom") setCustomTextReady(false);
    loadInitial();
  }, [loadInitial, typingMode]);

  // ── Time preset selection ─────────────────────────────────────
  const handlePresetSelect = useCallback((seconds: number | null) => {
    if (seconds === null) {
      setShowCustomInput(true);
      setTimeLimit(null);
    } else {
      setShowCustomInput(false);
      setTimeLimit(seconds);
    }
    setTimeLeft(null);
  }, []);

  const handleCustomConfirm = useCallback(() => {
    const mins = parseFloat(customMinutes);
    if (!isNaN(mins) && mins > 0 && mins <= 60) {
      setTimeLimit(Math.round(mins * 60));
      setShowCustomInput(false);
    }
  }, [customMinutes]);

  // ── Mode label ───────────────────────────────────────────────
  const MODE_LABELS: Partial<Record<TypingMode, string>> = {
    code: "Code", academic: "Academic", casual: "Casual",
    syntax: "Syntax", custom: "Custom", topic: "Topic Research",
    interview: "Interview Sim", compose: "Compose", quote: "Quotes",
  };

  const timerColor =
    timeLeft !== null && timeLeft <= 10 ? "text-destructive font-bold" :
    timeLeft !== null && timeLeft <= 30 ? "text-[--warning-text]" :
    "text-foreground";

  // ── Key hint (Space / Enter) when cursor is on whitespace ──
  const currentChar = passage[position] ?? "";
  const needsSpace  = status === "active" && currentChar === " ";
  const needsEnter  = status === "active" && currentChar === "\n";
  const showKeyHint = needsSpace || needsEnter;

  if (status === "completed" && result && (!useStreamingMode || timeLeft === 0)) {
    return (
      <div className="container-main py-12">
        <SessionResultPanel result={result} mode={typingMode} onRetry={handleReset} />
      </div>
    );
  }

  return (
    <div className="container-main py-8 md:py-12 flex flex-col gap-6">

      {/* ── Custom text paste panel ──────────────────────────── */}
      {typingMode === "custom" && !customTextReady && (
        <div className="flex flex-col gap-3 border border-border rounded bg-card p-5">
          <div className="flex items-center gap-2">
            <span className="eyebrow">Custom Text</span>
            <span className="text-xs text-muted-foreground font-mono">Paste any text to practice</span>
          </div>
          <textarea
            className="w-full h-36 px-3 py-2.5 rounded border border-border bg-background text-sm font-mono text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground/50"
            placeholder="Paste your text here — a code snippet, job description, article, or anything you want to type..."
            value={userCustomText}
            onChange={(e) => setUserCustomText(e.target.value)}
            autoFocus
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-mono">
              {userCustomText.trim().split(/\s+/).filter(Boolean).length} words
            </span>
            <button
              onClick={() => {
                if (userCustomText.trim().length > 10) {
                  setCustomTextReady(true);
                }
              }}
              disabled={userCustomText.trim().length <= 10}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded border border-foreground bg-foreground text-background text-sm font-medium transition-opacity disabled:opacity-40"
            >
              Start typing →
            </button>
          </div>
        </div>
      )}

      {/* ── Settings toolbar (shown when idle) ── */}
      {status === "idle" && loadState === "ready" && (
        <Tooltip.Provider>
        <div className="flex flex-col gap-2">

          <div className="flex items-center gap-2 flex-wrap">

            {/* ⏱ TIME */}
            <div className="flex items-center gap-1 rounded-md border border-border px-2 py-1">
              <Clock size={11} className="text-muted-foreground/50 mr-1 shrink-0" />
              <Tip label="No time limit — type until the passage ends">
                <button
                  onClick={() => { setTimeLimit(null); setTimeLeft(null); setShowCustomInput(false); }}
                  className={cn(
                    "px-2 py-0.5 rounded text-xs font-mono transition-all",
                    timeLimit === null && !showCustomInput
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >∞</button>
              </Tip>
              {TIME_PRESETS.map((preset) => {
                const isActive = preset.seconds !== null
                  ? timeLimit === preset.seconds && !showCustomInput
                  : showCustomInput;
                const tipLabel =
                  preset.seconds === null
                    ? "Set a custom time limit (1-60 min)"
                    : `${preset.label} timed session — timer starts on first keystroke`;
                return (
                  <Tip key={preset.label} label={tipLabel}>
                    <button
                      onClick={() => handlePresetSelect(preset.seconds)}
                      className={cn(
                        "px-2 py-0.5 rounded text-xs font-mono transition-all whitespace-nowrap",
                        isActive
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {preset.label}
                    </button>
                  </Tip>
                );
              })}
              {showCustomInput && (
                <div className="flex items-center gap-1 ml-1">
                  <input
                    type="number" min={1} max={60}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleCustomConfirm(); }}
                    className="w-12 px-1.5 py-0.5 rounded border border-border bg-background text-xs font-mono focus:outline-none focus:ring-1 focus:ring-ring"
                    placeholder="min"
                    autoFocus
                  />
                  <Tip label="Confirm custom time">
                    <button
                      onClick={handleCustomConfirm}
                      className="px-1.5 py-0.5 rounded border border-border text-xs font-mono hover:bg-accent transition-colors"
                    >✓</button>
                  </Tip>
                </div>
              )}
            </div>

            {/* 🎯 DIFFICULTY */}
            <div className="flex items-center gap-1 rounded-md border border-border px-2 py-1">
              <span className="text-[10px] font-mono text-muted-foreground/40 uppercase tracking-widest mr-1 shrink-0">diff</span>
              {DIFFICULTY_PRESETS.map((preset) => (
                <Tip key={preset.value} label={preset.description}>
                  <button
                    onClick={() => setDifficulty(preset.value)}
                    className={cn(
                      "px-2 py-0.5 rounded text-xs font-mono transition-all",
                      difficulty === preset.value
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {preset.label}
                  </button>
                </Tip>
              ))}
            </div>

            {/* 🌐 LANGUAGE dropdown — code mode only */}
            {typingMode === "code" && (
              <Select.Root value={codeLang} onValueChange={setCodeLang}>
                <Tip label="Programming language for code generation">
                  <Select.Trigger
                    className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-mono text-foreground bg-background hover:border-foreground/40 transition-colors focus:outline-none focus:ring-1 focus:ring-ring data-[state=open]:border-foreground/60 min-w-[100px]"
                    aria-label="Language"
                  >
                    <span className="text-[10px] text-muted-foreground/40 uppercase tracking-widest">lang</span>
                    <Select.Value />
                    <ChevronDown size={11} className="ml-auto text-muted-foreground" />
                  </Select.Trigger>
                </Tip>
                <Select.Portal>
                  <Select.Content
                    className="z-50 min-w-[140px] overflow-hidden rounded-md border border-border bg-background shadow-lg"
                    position="popper"
                    sideOffset={6}
                  >
                    <Select.Viewport className="p-1">
                      {CODE_LANGUAGES.map((lang) => (
                        <Select.Item
                          key={lang.value}
                          value={lang.value}
                          className="flex items-center gap-2 px-3 py-1.5 text-xs font-mono text-foreground rounded cursor-pointer select-none outline-none hover:bg-accent data-[highlighted]:bg-accent data-[state=checked]:font-semibold"
                        >
                          <Select.ItemText>{lang.label}</Select.ItemText>
                          <Select.ItemIndicator className="ml-auto">
                            <span className="text-foreground text-[10px]">✓</span>
                          </Select.ItemIndicator>
                        </Select.Item>
                      ))}
                    </Select.Viewport>
                  </Select.Content>
                </Select.Portal>
              </Select.Root>
            )}

            {/* 📁 CATEGORY dropdown — code mode only */}
            {typingMode === "code" && (
              <Select.Root value={codeSubCategory} onValueChange={setCodeSubCategory}>
                <Tip label={CODE_SUB_CATEGORY_OPTIONS.find(c => c.value === codeSubCategory)?.description ?? "Select code category"}>
                  <Select.Trigger
                    className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-mono text-foreground bg-background hover:border-foreground/40 transition-colors focus:outline-none focus:ring-1 focus:ring-ring data-[state=open]:border-foreground/60 min-w-[120px]"
                    aria-label="Category"
                  >
                    <span className="text-[10px] text-muted-foreground/40 uppercase tracking-widest">cat</span>
                    <Select.Value />
                    <ChevronDown size={11} className="ml-auto text-muted-foreground" />
                  </Select.Trigger>
                </Tip>
                <Select.Portal>
                  <Select.Content
                    className="z-50 min-w-[200px] overflow-hidden rounded-md border border-border bg-background shadow-lg"
                    position="popper"
                    sideOffset={6}
                  >
                    <Select.Viewport className="p-1">
                      {CODE_SUB_CATEGORY_OPTIONS.map((cat) => (
                        <Select.Item
                          key={cat.value}
                          value={cat.value}
                          className="flex items-start gap-2 px-3 py-2 text-xs font-mono text-foreground rounded cursor-pointer select-none outline-none hover:bg-accent data-[highlighted]:bg-accent data-[state=checked]:font-semibold"
                        >
                          <div>
                            <Select.ItemText>{cat.label}</Select.ItemText>
                            <p className="text-[10px] text-muted-foreground font-normal mt-0.5">{cat.description}</p>
                          </div>
                          <Select.ItemIndicator className="ml-auto mt-0.5">
                            <span className="text-foreground text-[10px]">✓</span>
                          </Select.ItemIndicator>
                        </Select.Item>
                      ))}
                    </Select.Viewport>
                  </Select.Content>
                </Select.Portal>
              </Select.Root>
            )}

          </div>

          {/* Context hint */}
          {(timeLimit !== null || typingMode === "code") && (
            <p className="text-xs text-muted-foreground/50 font-mono">
              {timeLimit !== null && <><Clock size={10} className="inline mr-1 opacity-50" />Timer starts on first keystroke{useStreamingMode ? " · streams as you type" : ""}{typingMode === "code" ? " · " : ""}</>}
              {typingMode === "code" && CODE_SUB_CATEGORY_OPTIONS.find(c => c.value === codeSubCategory)?.description}
            </p>
          )}

        </div>
        </Tooltip.Provider>
      )}

      {/* ── Header row ───────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Badge variant="square" className="text-xs">
            {MODE_LABELS[typingMode] ?? mode}
          </Badge>
          {/* Difficulty badge — always visible */}
          <span className={cn(
            "text-xs font-mono border rounded px-2 py-0.5",
            difficulty === "beginner" && "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
            difficulty === "intermediate" && "border-amber-500/40 text-amber-600 dark:text-amber-400",
            difficulty === "advanced" && "border-rose-500/40 text-rose-600 dark:text-rose-400",
          )}>
            {DIFFICULTY_PRESETS.find(d => d.value === difficulty)?.label}
          </span>
          {typingMode === "topic" && activeTopic && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground font-mono truncate max-w-48">
              <span className="truncate">{activeTopic}</span>
              <button
                onClick={handleChangeTopic}
                className="shrink-0 underline hover:text-foreground transition-colors"
              >
                change
              </button>
            </span>
          )}
          {timeLimit !== null && status === "idle" && (
            <span className="text-xs font-mono text-muted-foreground border border-border rounded px-2 py-0.5">
              {formatTime(timeLimit)}
            </span>
          )}
          {/* Streaming indicator */}
          {useStreamingMode && status === "active" && (
            <span className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground border border-border rounded px-2 py-0.5">
              {isFetchingChunk && <Loader2 size={10} className="animate-spin" />}
              <span>{chunkProgress}%</span>
            </span>
          )}
        </div>

        {status === "active" && (
          <div className="flex items-center gap-6">
            {timeLeft !== null && (
              <div className="text-center">
                <div className={cn("font-mono font-semibold text-lg tabular-nums", timerColor)}>
                  {formatTime(timeLeft)}
                </div>
                <div className="eyebrow">TIME</div>
              </div>
            )}
            <div className="text-center">
              <div className="font-mono font-semibold text-lg tabular-nums">{wpm}</div>
              <div className="eyebrow">WPM</div>
            </div>
            <div className="text-center">
              <div className="font-mono font-semibold text-lg tabular-nums">{accuracy}%</div>
              <div className="eyebrow">ACC</div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {typingMode === "topic" && voiceSupported && (
            <button
              onClick={() => setVoiceEnabled((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              aria-label={voiceEnabled ? "Disable voice narration" : "Enable voice narration"}
            >
              {voiceEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
              {voiceEnabled ? "Narrating" : "Read aloud"}
            </button>
          )}
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            aria-label="New passage"
          >
            <RotateCcw size={12} aria-hidden />
            New
          </button>
        </div>
      </div>

      {isOffline && (
        <div className="callout callout-info text-sm flex items-start gap-2">
          <Info size={14} className="shrink-0 mt-0.5" aria-hidden />
          <span>Practicing offline — AI-generated content will resume when you&apos;re back online.</span>
        </div>
      )}

      {/* ── Board appearance settings ──────────────────────────── */}
      <div className="flex flex-col gap-2">
        <button
          onClick={() => setShowBoardSettings((v) => !v)}
          className="self-start inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors font-mono"
          aria-expanded={showBoardSettings}
          aria-controls="board-settings-panel"
          id="board-settings-toggle"
        >
          <Palette size={12} aria-hidden />
          Board
          {showBoardSettings ? <ChevronUp size={11} aria-hidden /> : <ChevronDown size={11} aria-hidden />}
        </button>

        {showBoardSettings && (
          <div
            id="board-settings-panel"
            className="flex flex-wrap items-center gap-x-5 gap-y-3 px-3 py-3 rounded border border-border bg-card/60 backdrop-blur-sm animate-fade-up"
            role="group"
            aria-label="Board appearance settings"
          >
            {/* Board background */}
            <label className="flex items-center gap-2 text-xs text-muted-foreground font-mono cursor-pointer">
              <span>Board</span>
              <div className="relative w-6 h-6">
                <input
                  type="color"
                  value={boardBg}
                  onChange={(e) => setBoardBg(e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="Board background color"
                  id="board-bg-picker"
                />
                <div
                  className="w-6 h-6 rounded border border-border shadow-sm"
                  style={{ backgroundColor: boardBg }}
                  aria-hidden
                />
              </div>
            </label>

            {/* Text color */}
            <label className="flex items-center gap-2 text-xs text-muted-foreground font-mono cursor-pointer">
              <span>Text</span>
              <div className="relative w-6 h-6">
                <input
                  type="color"
                  value={boardText}
                  onChange={(e) => setBoardText(e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="Board text color"
                  id="board-text-picker"
                />
                <div
                  className="w-6 h-6 rounded border border-border shadow-sm"
                  style={{ backgroundColor: boardText }}
                  aria-hidden
                />
              </div>
            </label>

            {/* Font size — ± buttons + slider */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>Size</span>
              <button
                onClick={() => setFontSize(s => Math.max(11, s - 1))}
                className="w-5 h-5 rounded border border-border flex items-center justify-center hover:bg-accent transition-colors text-foreground"
                aria-label="Decrease font size"
              >−</button>
              <span className="tabular-nums w-8 text-center text-foreground">{fontSize}px</span>
              <button
                onClick={() => setFontSize(s => Math.min(30, s + 1))}
                className="w-5 h-5 rounded border border-border flex items-center justify-center hover:bg-accent transition-colors text-foreground"
                aria-label="Increase font size"
              >+</button>
              <input
                type="range"
                min={11}
                max={30}
                step={1}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-20 accent-foreground"
                aria-label="Font size slider"
                id="board-font-size"
              />
            </div>

            {/* Font family — searchable picker */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>Font</span>
              <FontPicker value={fontFamily} onChange={setFontFamily} />
            </div>

            {/* Reset to defaults */}
            <button
              onClick={() => { setBoardBg("#ffffff"); setBoardText("#000000"); setFontSize(21); setBoardHeight(320); setFontFamily(DEFAULT_FONT_CSS); }}
              className="ml-auto text-xs text-muted-foreground hover:text-foreground font-mono underline underline-offset-2 transition-colors"
              id="board-reset-defaults"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* ── Topic picker ──────────────────────────────────────────── */}
      {typingMode === "topic" && showTopicPicker && (
        <div className="border border-border rounded bg-card p-6 flex flex-col gap-5">
          <div>
            <p className="text-sm font-medium mb-1">What would you like to type about?</p>
            <p className="text-xs text-muted-foreground">Enter any topic — history, science, philosophy, culture…</p>
          </div>

          {/* Input row */}
          <div className="flex gap-2">
            <input
              id="topic-input"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleTopicSubmit(); }}
              placeholder="e.g. The history of the internet"
              autoFocus
              className="flex-1 px-3 py-2 rounded border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring/30 font-sans"
            />
            <button
              onClick={() => setTopicInput(pickRandom(RANDOM_TOPICS))}
              className="px-3 py-2 rounded border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors font-mono"
              title="Pick a random topic"
            >
              Random
            </button>
            <button
              onClick={handleTopicSubmit}
              disabled={!topicInput.trim()}
              className="px-4 py-2 rounded bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Generate →
            </button>
          </div>

          {/* Quick-pick chips */}
          <div className="flex flex-wrap gap-2">
            {QUICK_TOPICS.map((qt) => (
              <button
                key={qt}
                onClick={() => { setTopicInput(qt); }}
                className={cn(
                  "px-2.5 py-1 rounded border text-xs font-mono transition-colors",
                  topicInput === qt
                    ? "border-foreground text-foreground bg-foreground/5"
                    : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/50"
                )}
              >
                {qt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Typing surface */}
      {!showTopicPicker && (
      <div
        ref={containerRef}
        tabIndex={0}
        role="textbox"
        aria-label="Typing area"
        aria-multiline
        aria-readonly={status === "completed"}
        aria-describedby="typing-instructions"
        className={cn(
          "typing-surface p-6 rounded",
          "focus:outline-none focus:ring-2 focus:ring-ring/30",
          "cursor-text select-none overflow-hidden relative"
        )}
        style={{
          backgroundColor: boardBg,
          color: boardText,
          fontSize: `${fontSize}px`,
          fontFamily: fontFamily,
          minHeight: `${boardHeight}px`,
        }}
        onFocus={() => inputRef.current?.focus()}
      >
        {loadState === "loading" && (
          <div className="flex flex-col gap-2.5 py-10 px-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
              <span>Generating passage</span>
              <span className="tabular-nums">{Math.round(fakeProgress)}%</span>
            </div>
            <div className="h-px w-full bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-foreground rounded-full transition-all duration-150 ease-out"
                style={{ width: `${fakeProgress}%` }}
              />
            </div>
          </div>
        )}

        {loadState === "error" && (
          <div className="text-sm text-destructive">
            Failed to load passage.{" "}
            <button onClick={loadInitial} className="underline hover:no-underline">Try again</button>
          </div>
        )}

        {loadState === "ready" && passage && (
          <div
            className="leading-[1.75] tracking-wide break-words max-w-full"
            style={{ textAlign: "justify", textAlignLast: "left", wordSpacing: "normal", hyphens: "auto", whiteSpace: "normal" }}
            aria-live="off"
          >
            {renderedChars}
          </div>
        )}

        <input ref={inputRef} className="sr-only" aria-hidden="true" readOnly tabIndex={-1} />
      </div>
      )} {/* end !showTopicPicker */}

      <p id="typing-instructions" className="sr-only">
        Start typing the passage above. The text will highlight as you type. Press Backspace to correct errors.
      </p>

      {/* ── Space / Enter key hint — fixed height, opacity only, no layout shift ── */}
      <div
        className={cn(
          "h-8 flex items-center justify-center gap-2 rounded transition-opacity duration-200",
          showKeyHint ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        aria-live="polite"
        aria-atomic
      >
        <kbd
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-border bg-card shadow-sm font-mono text-xs text-foreground"
        >
          {needsEnter ? (
            <>
              <span className="text-base leading-none">&#8629;</span>
              Enter
            </>
          ) : (
            <>
              <span className="text-base leading-none">&#9251;</span>
              Space
            </>
          )}
        </kbd>
        <span className="text-xs text-muted-foreground font-mono">
          press to continue
        </span>
      </div>

      {loadState === "ready" && status === "idle" && (
        <p className="text-xs text-muted-foreground text-center font-mono">
          {timeLimit !== null
            ? `${formatTime(timeLimit)} · Start typing to begin the countdown · Backspace to correct`
            : "Start typing to begin · Backspace to correct · Tab ignored"}
        </p>
      )}

      {typingMode === "topic" && voiceEnabled && voiceSupported && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="font-mono">Speed</span>
          <input
            type="range" min={0.5} max={1.5} step={0.05} value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="w-32 accent-foreground" aria-label="Narration speed"
          />
          <span className="font-mono tabular-nums">{rate.toFixed(2)}x</span>
        </div>
      )}

      {typingMode === "topic" && sources.length > 0 && (
        <div className="border-t border-border pt-4">
          <p className="eyebrow mb-3">Sources</p>
          <ul className="flex flex-col gap-1.5">
            {sources.map((src, i) => (
              <li key={i} className="text-xs">
                <a href={src.url} target="_blank" rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors">
                  {src.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Quote attribution ─────────────────────────────────── */}
      {typingMode === "quote" && quoteAttribution && status !== "completed" && (
        <p className="text-sm text-muted-foreground italic text-center font-serif">
          — {quoteAttribution.author}
          {quoteAttribution.source && (
            <span className="not-italic text-xs ml-1 opacity-60">
              · {quoteAttribution.source}
            </span>
          )}
        </p>
      )}

      {/* ── Achievement toasts ────────────────────────────────── */}
      <AchievementToast
        type="pb"
        message={`New Personal Best — ${pbToast.wpm} WPM!`}
        subtext={`in ${pbToast.mode} mode`}
        visible={pbToast.visible}
        onDismiss={() => setPbToast((p) => ({ ...p, visible: false }))}
      />
      <AchievementToast
        type="streak"
        message={`${streakToast.streak}-day streak!`}
        subtext="Keep coming back every day"
        visible={streakToast.visible}
        onDismiss={() => setStreakToast((p) => ({ ...p, visible: false }))}
      />
    </div>
  );
}
