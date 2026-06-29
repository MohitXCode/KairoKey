"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Code2, Briefcase, GraduationCap,
  Zap, Target, BookOpen, Compass,
  Turtle, Rabbit, Rocket, Trophy,
  ChevronRight, ChevronLeft, Check,
  Keyboard, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Persona } from "@/lib/supabase/types";

// ── Constants ─────────────────────────────────────────────────

const TOTAL_STEPS = 5;

const PERSONAS = [
  {
    id: "coder" as Persona,
    icon: Code2,
    label: "Developer",
    subtitle: "Built for the terminal",
    description: "Syntax-highlighted passages, dense monospace layout, symbol-heavy modes. For engineers who live in their editor.",
    features: ["Syntax highlighting", "JetBrains Mono surface", "Symbol-dense modes"],
    gradient: "from-violet-500/10 to-indigo-500/10",
    glowColor: "rgba(139,92,246,0.25)",
    accentColor: "#8b5cf6",
  },
  {
    id: "office" as Persona,
    icon: Briefcase,
    label: "Professional",
    subtitle: "Document-focused flow",
    description: "Business prose, email drafts, meeting notes — in a clean document-style layout. Professional tone, zero clutter.",
    features: ["Business email modes", "Instrument Sans", "Document-style layout"],
    gradient: "from-sky-500/10 to-cyan-500/10",
    glowColor: "rgba(14,165,233,0.25)",
    accentColor: "#0ea5e9",
  },
  {
    id: "school" as Persona,
    icon: GraduationCap,
    label: "Learner",
    subtitle: "Encouraging & guided",
    description: "Larger font, rounded cards, gentler coaching tone. Perfect for students or anyone starting their typing journey.",
    features: ["Larger base font", "Rounded card style", "Encouraging coach"],
    gradient: "from-emerald-500/10 to-teal-500/10",
    glowColor: "rgba(16,185,129,0.25)",
    accentColor: "#10b981",
  },
] as const;

const GOALS = [
  { id: "daily",   icon: Target,   label: "Practice daily",        desc: "Build a consistent habit" },
  { id: "work",    icon: Briefcase, label: "Improve for work",      desc: "Speed up professional typing" },
  { id: "code",    icon: Code2,    label: "Get faster at coding",  desc: "Master symbols & shortcuts" },
  { id: "explore", icon: Compass,  label: "Just exploring",        desc: "See what KairoKey can do" },
] as const;
type Goal = (typeof GOALS)[number]["id"];

const EXPERIENCE_LEVELS = [
  {
    id: "novice",
    icon: Turtle,
    label: "Novice",
    wpmHint: "< 30 WPM",
    desc: "Still learning the keyboard layout",
    delay: "ob-card-in-0",
  },
  {
    id: "intermediate",
    icon: Rabbit,
    label: "Intermediate",
    wpmHint: "30–60 WPM",
    desc: "Comfortable, but could be faster",
    delay: "ob-card-in-1",
  },
  {
    id: "advanced",
    icon: Rocket,
    label: "Advanced",
    wpmHint: "60–100 WPM",
    desc: "Quick and accurate typist",
    delay: "ob-card-in-2",
  },
  {
    id: "expert",
    icon: Trophy,
    label: "Expert",
    wpmHint: "> 100 WPM",
    desc: "Fingers barely touch the keys",
    delay: "ob-card-in-3",
  },
] as const;
type Experience = (typeof EXPERIENCE_LEVELS)[number]["id"];

// Floating background key labels
const FLOAT_KEYS = ["⌘","⇧","⌃","⌥","↩","⌫","⇥","fn","esc","⌦","⇪","⌤"];

// ── Progress Bar ───────────────────────────────────────────────

function StepProgress({ step }: { step: number }) {
  return (
    <div className="w-full mb-8">
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs text-muted-foreground font-mono">
          Step {step} of {TOTAL_STEPS}
        </span>
        <span className="text-xs text-muted-foreground font-mono">
          {Math.round((step / TOTAL_STEPS) * 100)}%
        </span>
      </div>
      <div className="h-1.5 w-full bg-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${(step / TOTAL_STEPS) * 100}%`,
            background: "linear-gradient(90deg, #8b5cf6, #C299FF)",
          }}
        />
      </div>
      {/* Step dots */}
      <div className="flex justify-between mt-2">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "w-1.5 h-1.5 rounded-full transition-all duration-300",
              i < step
                ? "bg-[#C299FF] scale-125"
                : i === step - 1
                ? "bg-[#C299FF]"
                : "bg-border"
            )}
          />
        ))}
      </div>
    </div>
  );
}

// ── Floating Background Keys ───────────────────────────────────

function FloatingKeys() {
  return (
    <div aria-hidden className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0">
      {FLOAT_KEYS.map((key, i) => {
        const floatClass = `ob-float-${(i % 6) + 1}`;
        const positions = [
          { top: "8%",  left: "6%" },
          { top: "15%", left: "88%" },
          { top: "30%", left: "3%" },
          { top: "45%", left: "92%" },
          { top: "62%", left: "8%" },
          { top: "75%", left: "86%" },
          { top: "85%", left: "15%" },
          { top: "20%", left: "50%" },
          { top: "55%", left: "78%" },
          { top: "68%", left: "40%" },
          { top: "90%", left: "55%" },
          { top: "38%", left: "60%" },
        ];
        const pos = positions[i];
        return (
          <div
            key={i}
            className={cn("absolute font-mono text-foreground/10 text-2xl font-bold", floatClass)}
            style={{ top: pos.top, left: pos.left }}
          >
            {key}
          </div>
        );
      })}
    </div>
  );
}

// ── Step 1: Welcome ────────────────────────────────────────────

function WelcomeStep({
  displayName,
  onNext,
}: {
  displayName: string;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-6">
      {/* Celebration emoji */}
      <div className="ob-celebrate text-7xl select-none" role="img" aria-label="celebration">
        🎉
      </div>

      <div className="space-y-3 ob-slide-up-1">
        <h2 className="font-display text-4xl sm:text-5xl leading-tight">
          Hey{" "}
          <span className="ob-shimmer-text font-display">
            {displayName || "there"}
          </span>
          ,<br />welcome aboard!
        </h2>
        <p className="text-muted-foreground text-base max-w-sm mx-auto leading-relaxed">
          Your account is live. Let&apos;s personalise KairoKey to match exactly
          how you type — it takes under a minute.
        </p>
      </div>

      {/* Feature pills */}
      <div className="flex flex-wrap justify-center gap-2 ob-slide-up-2">
        {["AI Coach", "Finger Heatmaps", "Race Mode", "Diagnostics"].map((feat) => (
          <span
            key={feat}
            className="px-3 py-1 rounded-full border border-border text-xs text-muted-foreground bg-card"
          >
            {feat}
          </span>
        ))}
      </div>

      <Button
        id="ob-welcome-next"
        onClick={onNext}
        size="lg"
        className="ob-slide-up-3 gap-2 mt-2 min-w-48"
      >
        Let&apos;s go
        <ChevronRight size={16} />
      </Button>
    </div>
  );
}

// ── Step 2: Persona ────────────────────────────────────────────

function PersonaStep({
  selected,
  onSelect,
  onNext,
  onBack,
}: {
  selected: Persona | null;
  onSelect: (p: Persona) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="ob-slide-up text-center sm:text-left">
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mb-1">
          Step 2 — Persona
        </p>
        <h2 className="font-display text-3xl sm:text-4xl">How do you type?</h2>
        <p className="text-muted-foreground text-sm mt-1">
          KairoKey adapts its layout, typography, and coaching tone to your style.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {PERSONAS.map((persona, i) => {
          const Icon = persona.icon;
          const isSelected = selected === persona.id;
          return (
            <button
              key={persona.id}
              id={`ob-persona-${persona.id}`}
              onClick={() => onSelect(persona.id)}
              aria-pressed={isSelected}
              className={cn(
                `ob-card-in-${i}`,
                "relative text-left border rounded-xl p-5 transition-all duration-300 cursor-pointer overflow-hidden",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C299FF]",
                isSelected
                  ? "ob-card-selected border-[#C299FF] bg-card"
                  : "border-border bg-card hover:border-muted-foreground hover:bg-card/80"
              )}
              style={isSelected ? { boxShadow: `0 0 28px -4px ${persona.glowColor}` } : {}}
            >
              {/* Gradient blob */}
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-300 rounded-xl",
                  persona.gradient,
                  isSelected && "opacity-100"
                )}
                aria-hidden
              />

              {/* Selected check */}
              {isSelected && (
                <div
                  className="absolute top-3 right-3 ob-check-pop w-5 h-5 rounded-full flex items-center justify-center"
                  style={{ background: persona.accentColor }}
                  aria-hidden
                >
                  <Check size={11} className="text-white" />
                </div>
              )}

              <div className="relative z-10 space-y-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center border border-border/50"
                  style={isSelected ? { background: persona.glowColor, borderColor: persona.accentColor + "55" } : {}}
                >
                  <Icon size={20} style={isSelected ? { color: persona.accentColor } : {}} className="text-muted-foreground" />
                </div>

                <div>
                  <p className="font-semibold text-base">{persona.label}</p>
                  <p className="text-xs text-muted-foreground">{persona.subtitle}</p>
                </div>

                <p className="text-sm text-muted-foreground leading-relaxed text-[13px]">
                  {persona.description}
                </p>

                <ul className="flex flex-col gap-1">
                  {persona.features.map((feat) => (
                    <li key={feat} className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <span
                        className={cn("w-1 h-1 rounded-full flex-shrink-0")}
                        style={{ background: isSelected ? persona.accentColor : undefined }}
                        aria-hidden
                      />
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
            </button>
          );
        })}
      </div>

      <StepNavigation
        onNext={onNext}
        onBack={onBack}
        canNext={selected !== null}
        nextLabel="Continue"
      />
    </div>
  );
}

// ── Step 3: Typing Goal ────────────────────────────────────────

function GoalStep({
  goalWpm,
  setGoalWpm,
  useCase,
  setUseCase,
  onNext,
  onBack,
}: {
  goalWpm: number;
  setGoalWpm: (v: number) => void;
  useCase: Goal | null;
  setUseCase: (g: Goal) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const prevWpm = useRef(goalWpm);
  const [tickKey, setTickKey] = useState(0);

  const handleSlider = (v: number) => {
    if (v !== prevWpm.current) {
      prevWpm.current = v;
      setTickKey((k) => k + 1);
      setGoalWpm(v);
    }
  };

  const wpmLabel =
    goalWpm < 40 ? "Just getting started" :
    goalWpm < 60 ? "Getting comfortable" :
    goalWpm < 80 ? "Solid typist" :
    goalWpm < 100 ? "Quick fingers" :
    goalWpm < 130 ? "Fast & accurate" :
    "Elite territory 🚀";

  // Compute gradient fill % for the slider track
  const sliderPct = ((goalWpm - 20) / (200 - 20)) * 100;

  return (
    <div className="flex flex-col gap-6">
      <div className="ob-slide-up text-center sm:text-left">
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mb-1">
          Step 3 — Goal
        </p>
        <h2 className="font-display text-3xl sm:text-4xl">Set your WPM target</h2>
        <p className="text-muted-foreground text-sm mt-1">
          We&apos;ll tailor your practice plan around this goal.
        </p>
      </div>

      {/* WPM Slider */}
      <div className="bg-card border border-border rounded-xl p-6 ob-slide-up-1 space-y-4">
        {/* Display */}
        <div className="flex items-end justify-between">
          <div>
            <div
              key={tickKey}
              className="ob-wpm-tick font-mono text-5xl font-bold text-foreground leading-none"
            >
              {goalWpm}
            </div>
            <div className="text-xs text-muted-foreground mt-1 font-mono">words per minute</div>
          </div>
          <div className="text-right">
            <span className="text-sm text-muted-foreground italic">{wpmLabel}</span>
          </div>
        </div>

        {/* Slider with gradient fill */}
        <div className="relative">
          <input
            id="ob-wpm-slider"
            type="range"
            min={20}
            max={200}
            step={5}
            value={goalWpm}
            onChange={(e) => handleSlider(Number(e.target.value))}
            className="ob-slider"
            style={{
              background: `linear-gradient(to right, #8b5cf6 0%, #C299FF ${sliderPct}%, var(--border) ${sliderPct}%, var(--border) 100%)`,
            }}
            aria-label="Target WPM"
          />
        </div>

        {/* Tick marks */}
        <div className="flex justify-between text-xs text-muted-foreground font-mono mt-1">
          <span>20</span>
          <span>60</span>
          <span>100</span>
          <span>140</span>
          <span>200</span>
        </div>
      </div>

      {/* Use Case */}
      <div className="ob-slide-up-2">
        <p className="text-sm font-medium mb-3">What&apos;s your main reason for joining?</p>
        <div className="grid grid-cols-2 gap-3">
          {GOALS.map((goal, i) => {
            const Icon = goal.icon;
            const isSelected = useCase === goal.id;
            return (
              <button
                key={goal.id}
                id={`ob-goal-${goal.id}`}
                onClick={() => setUseCase(goal.id)}
                aria-pressed={isSelected}
                className={cn(
                  `ob-card-in-${i}`,
                  "text-left border rounded-lg p-4 transition-all duration-200 cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C299FF]",
                  isSelected
                    ? "ob-card-selected border-[#C299FF] bg-card"
                    : "border-border bg-card hover:border-muted-foreground"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "mt-0.5 p-1.5 rounded-md border border-border/50 transition-colors",
                    isSelected && "bg-[#C299FF]/10 border-[#C299FF]/40"
                  )}>
                    <Icon size={14} className={isSelected ? "text-[#C299FF]" : "text-muted-foreground"} />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-tight">{goal.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{goal.desc}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <StepNavigation
        onNext={onNext}
        onBack={onBack}
        canNext={useCase !== null}
        nextLabel="Continue"
      />
    </div>
  );
}

// ── Step 4: Experience ────────────────────────────────────────

function ExperienceStep({
  experience,
  setExperience,
  onNext,
  onBack,
}: {
  experience: Experience | null;
  setExperience: (e: Experience) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="ob-slide-up text-center sm:text-left">
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mb-1">
          Step 4 — Experience
        </p>
        <h2 className="font-display text-3xl sm:text-4xl">How fast are you now?</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Be honest — this calibrates your starting difficulty.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {EXPERIENCE_LEVELS.map((lvl) => {
          const Icon = lvl.icon;
          const isSelected = experience === lvl.id;
          return (
            <button
              key={lvl.id}
              id={`ob-exp-${lvl.id}`}
              onClick={() => setExperience(lvl.id)}
              aria-pressed={isSelected}
              className={cn(
                lvl.delay,
                "relative text-center border rounded-xl p-5 transition-all duration-250 cursor-pointer flex flex-col items-center gap-3",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C299FF]",
                isSelected
                  ? "ob-card-selected border-[#C299FF] bg-card ob-glow-pulse"
                  : "border-border bg-card hover:border-muted-foreground"
              )}
            >
              {isSelected && (
                <div className="absolute top-2 right-2 ob-check-pop w-4 h-4 rounded-full bg-[#C299FF] flex items-center justify-center" aria-hidden>
                  <Check size={9} className="text-black" />
                </div>
              )}
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center border border-border/50 transition-all duration-300",
                isSelected && "border-[#C299FF]/40 bg-[#C299FF]/10"
              )}>
                <Icon size={22} className={isSelected ? "text-[#C299FF]" : "text-muted-foreground"} />
              </div>
              <div>
                <p className="font-semibold text-sm">{lvl.label}</p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{lvl.wpmHint}</p>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">{lvl.desc}</p>
            </button>
          );
        })}
      </div>

      <StepNavigation
        onNext={onNext}
        onBack={onBack}
        canNext={experience !== null}
        nextLabel="Almost done →"
      />
    </div>
  );
}

// ── Step 5: Ready ──────────────────────────────────────────────

function ReadyStep({
  displayName,
  persona,
  goalWpm,
  useCase,
  experience,
  onSubmit,
  onBack,
  isPending,
  error,
}: {
  displayName: string;
  persona: Persona | null;
  goalWpm: number;
  useCase: Goal | null;
  experience: Experience | null;
  onSubmit: () => void;
  onBack: () => void;
  isPending: boolean;
  error: string | null;
}) {
  const personaInfo = PERSONAS.find((p) => p.id === persona);
  const expInfo = EXPERIENCE_LEVELS.find((e) => e.id === experience);
  const goalInfo = GOALS.find((g) => g.id === useCase);

  const summaryItems = [
    { label: "Persona",    value: personaInfo?.label ?? "—",   icon: personaInfo?.icon ?? Keyboard },
    { label: "WPM Goal",   value: `${goalWpm} WPM`,            icon: Zap },
    { label: "Motivation", value: goalInfo?.label ?? "—",      icon: goalInfo?.icon ?? Target },
    { label: "Level",      value: expInfo?.label ?? "—",       icon: expInfo?.icon ?? BookOpen },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="ob-slide-up text-center">
        <div className="text-5xl ob-celebrate select-none" role="img" aria-label="rocket">🚀</div>
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mt-4 mb-1">
          Step 5 — Ready
        </p>
        <h2 className="font-display text-3xl sm:text-4xl">
          Your profile is set,{" "}
          <span className="ob-shimmer-text font-display">{displayName}</span>
        </h2>
        <p className="text-muted-foreground text-sm mt-2">
          Here&apos;s a summary of your setup. You can always change these in Settings.
        </p>
      </div>

      {/* Summary card */}
      <div className="grid grid-cols-2 gap-3 ob-slide-up-1">
        {summaryItems.map((item, i) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={cn(
                `ob-card-in-${i}`,
                "border border-border bg-card rounded-xl p-4 flex items-start gap-3"
              )}
            >
              <div className="mt-0.5 w-8 h-8 rounded-lg bg-[#C299FF]/10 border border-[#C299FF]/20 flex items-center justify-center flex-shrink-0">
                <Icon size={15} className="text-[#C299FF]" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-sm font-medium">{item.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* What awaits */}
      <div className="border border-border rounded-xl p-4 bg-gradient-to-br from-[#C299FF]/5 to-transparent ob-slide-up-2">
        <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono mb-3">What&apos;s waiting for you</p>
        <ul className="space-y-2">
          {[
            "Your personalised typing dashboard",
            "AI-powered keystroke diagnostics",
            "Adaptive practice sessions",
            "Race against others in real-time",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check size={13} className="text-[#C299FF] flex-shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      {error && (
        <div className="callout callout-error text-sm" role="alert">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-3 ob-slide-up-3">
        <Button
          id="ob-launch-dashboard"
          onClick={onSubmit}
          disabled={isPending}
          loading={isPending}
          size="lg"
          className="w-full sm:w-auto sm:min-w-56 gap-2"
        >
          Launch my dashboard
          <ArrowRight size={15} />
        </Button>
        <button
          onClick={onBack}
          disabled={isPending}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
        >
          <ChevronLeft size={14} />
          Go back
        </button>
      </div>
    </div>
  );
}

// ── Shared Navigation ─────────────────────────────────────────

function StepNavigation({
  onNext,
  onBack,
  canNext,
  nextLabel = "Continue",
}: {
  onNext: () => void;
  onBack: () => void;
  canNext: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between pt-2">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ChevronLeft size={14} />
        Back
      </button>
      <Button
        id="ob-next"
        onClick={onNext}
        disabled={!canNext}
        className="gap-2 min-w-36"
      >
        {nextLabel}
        <ChevronRight size={14} />
      </Button>
    </div>
  );
}

// ── Main Exported Component ───────────────────────────────────

export function OnboardingForm({ displayName: initialName }: { displayName?: string }) {
  const [step, setStep] = useState(1);
  const [displayName] = useState(initialName ?? "");

  // Step 2 state
  const [persona, setPersona] = useState<Persona | null>(null);
  // Step 3 state
  const [goalWpm, setGoalWpm] = useState(60);
  const [useCase, setUseCase] = useState<Goal | null>(null);
  // Step 4 state
  const [experience, setExperience] = useState<Experience | null>(null);
  // Final
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Scroll to top on step change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const next = () => setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  const back = () => setStep((s) => Math.max(s - 1, 1));

  const handleSubmit = () => {
    if (!persona || !useCase || !experience) return;
    setError(null);

    startTransition(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Session expired — please sign in again.");
        return;
      }

      // 1. Upsert profile (persona + display_name)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: upsertError } = await (supabase as any)
        .from("profiles")
        .upsert({
          user_id: user.id,
          persona,
          display_name: (displayName || user.user_metadata?.display_name || "").trim(),
        });

      if (upsertError) {
        setError("Failed to save your profile. Please try again.");
        return;
      }

      // 2. Save additional prefs to Auth user_metadata (no migration needed)
      const { error: metaError } = await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          onboarding_goal_wpm: goalWpm,
          onboarding_use_case: useCase,
          onboarding_experience: experience,
          onboarding_completed: true,
        },
      });

      if (metaError) {
        // Non-fatal — still proceed to dashboard
        console.warn("[onboarding] metadata update failed:", metaError.message);
      }

      router.push("/dashboard");
    });
  };

  // Which step to render
  const renderStep = () => {
    switch (step) {
      case 1:
        return <WelcomeStep displayName={displayName} onNext={next} />;
      case 2:
        return (
          <PersonaStep
            selected={persona}
            onSelect={setPersona}
            onNext={next}
            onBack={back}
          />
        );
      case 3:
        return (
          <GoalStep
            goalWpm={goalWpm}
            setGoalWpm={setGoalWpm}
            useCase={useCase}
            setUseCase={setUseCase}
            onNext={next}
            onBack={back}
          />
        );
      case 4:
        return (
          <ExperienceStep
            experience={experience}
            setExperience={setExperience}
            onNext={next}
            onBack={back}
          />
        );
      case 5:
        return (
          <ReadyStep
            displayName={displayName}
            persona={persona}
            goalWpm={goalWpm}
            useCase={useCase}
            experience={experience}
            onSubmit={handleSubmit}
            onBack={back}
            isPending={isPending}
            error={error}
          />
        );
    }
  };

  return (
    <>
      <FloatingKeys />
      <div className="relative z-10">
        {step > 1 && <StepProgress step={step} />}
        <div key={step}>{renderStep()}</div>
      </div>
    </>
  );
}
