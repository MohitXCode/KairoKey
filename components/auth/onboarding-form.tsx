"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Code2, Briefcase, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Persona } from "@/lib/supabase/types";

const PERSONAS = [
  {
    id: "coder" as Persona,
    icon: <Code2 size={28} />,
    label: "Developer",
    subtitle: "Coder persona",
    description:
      "Dense monospace layout. Syntax-highlighted practice passages. $ prompt-style copy. Built for developers who live in terminals.",
    features: ["Syntax highlighting ON", "JetBrains Mono typing surface", "Symbol-dense modes available"],
  },
  {
    id: "office" as Persona,
    icon: <Briefcase size={28} />,
    label: "Office Professional",
    subtitle: "Office persona",
    description:
      "Document-style layout in Instrument Sans. Business prose optimized — emails, reports, meeting notes. Professional tone throughout. No code, no clutter.",
    features: ["Business email & report modes", "Instrument Sans typography", "Clean document-style layout"],
  },
  {
    id: "school" as Persona,
    icon: <GraduationCap size={28} />,
    label: "Learner",
    subtitle: "School persona",
    description:
      "Slightly larger base font, rounded cards, gentler coaching tone. Great for younger users or anyone just getting started.",
    features: ["Larger base font (+2px)", "Rounded card style", "Encouraging coach tone"],
  },
] as const;

export function OnboardingForm() {
  const [selected, setSelected] = useState<Persona | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = () => {
    if (!selected) return;
    if (!displayName.trim()) {
      setError("Please enter your display name");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError("Session expired — please sign in again.");
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: upsertError } = await (supabase as any)
        .from("profiles")
        .upsert({
          user_id: user.id,
          persona: selected,
          display_name: displayName.trim(),
        });

      if (upsertError) {
        setError("Failed to save profile. Please try again.");
        return;
      }

      router.push("/dashboard");
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Display name */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="onboarding-name" className="text-sm font-medium">
          Your display name
        </label>
        <input
          id="onboarding-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="What should we call you?"
          className="flex h-10 w-full bg-input text-foreground border border-border rounded px-3 py-2 text-sm font-sans placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/50 focus:border-ring"
          maxLength={50}
        />
      </div>

      {/* Persona cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {PERSONAS.map((persona) => (
          <button
            key={persona.id}
            onClick={() => setSelected(persona.id)}
            id={`persona-${persona.id}`}
            aria-pressed={selected === persona.id}
            className={cn(
              "text-left border rounded p-5 transition-all duration-200 cursor-pointer",
              "focus-ring",
              selected === persona.id
                ? "border-foreground bg-card"
                : "border-border bg-card hover:border-muted-foreground"
            )}
          >
            <div className="text-muted-foreground mb-4">{persona.icon}</div>
            <p className="font-semibold text-base mb-0.5">{persona.label}</p>
            <p className="eyebrow mb-3">{persona.subtitle}</p>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              {persona.description}
            </p>
            <ul className="flex flex-col gap-1">
              {persona.features.map((feat) => (
                <li key={feat} className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span
                    className={cn(
                      "w-1 h-1 rounded-full",
                      selected === persona.id ? "bg-foreground" : "bg-muted-foreground"
                    )}
                    aria-hidden
                  />
                  {feat}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      {error && (
        <div className="callout callout-error text-sm" role="alert">
          {error}
        </div>
      )}

      <Button
        id="onboarding-submit"
        onClick={handleSubmit}
        disabled={!selected || !displayName.trim() || isPending}
        loading={isPending}
        size="lg"
        className="w-full sm:w-auto sm:self-center sm:min-w-48"
      >
        Start Typing
      </Button>
    </div>
  );
}
