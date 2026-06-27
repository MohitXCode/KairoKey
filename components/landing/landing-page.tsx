"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Keyboard,
  Zap,
  BarChart3,
  Trophy,
  BookOpen,
  Code2,
  Brain,
  ArrowRight,
  Fingerprint,
  Timer,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BorderGlow } from "@/components/ui/border-glow";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";

/* ─── Stats Marquee data ─────────────────────── */
const MARQUEE_STATS = [
  { label: "WPM analyzed", value: "2.4M+" },
  { label: "Accuracy improved avg", value: "18%" },
  { label: "AI Coach sessions", value: "140K+" },
  { label: "Characters diagnosed", value: "890M+" },
  { label: "Active typists", value: "32K" },
  { label: "Fingers mapped", value: "10" },
  { label: "Groq tokens/sec", value: "500+" },
  { label: "Modes available", value: "6" },
];

/* ─── Mode cards ─────────────────────────────── */
const MODES = [
  {
    id: "practice",
    icon: <Keyboard size={20} />,
    label: "AI Practice",
    description:
      "AI-generated passages tailored to your weak spots. Coder, Academic, Casual, Syntax — your session, your rules.",
    href: "/test",
    badge: "Core",
    badgeVariant: "default" as const,
  },
  {
    id: "topic",
    icon: <BookOpen size={20} />,
    label: "Learn While You Type",
    description:
      "Type real knowledge. Tavily searches a topic, AI synthesizes a passage — you learn it character by character.",
    href: "/test?mode=topic",
    badge: "AI-Powered",
    badgeVariant: "indigo" as const,
  },
  {
    id: "interview",
    icon: <Timer size={20} />,
    label: "Interview Simulation",
    description:
      "A countdown clock, a coding prompt, keystroke telemetry. Shareable result card for X or LinkedIn.",
    href: "/test?mode=interview",
    badge: "New",
    badgeVariant: "teal" as const,
  },
  {
    id: "compose",
    icon: <Code2 size={20} />,
    label: "Compose Under Load",
    description:
      "Open-ended prompt. Write your original solution from scratch under keystroke telemetry.",
    href: "/test?mode=compose",
    badge: "Advanced",
    badgeVariant: "green" as const,
  },
  {
    id: "coach",
    icon: <Brain size={20} />,
    label: "AI Coach Verdict",
    description:
      "After every session, Groq diagnoses your specific bottleneck — not generic encouragement.",
    href: "/dashboard",
    badge: "AI",
    badgeVariant: "indigo" as const,
  },
] as const;

/* ─── Feature highlights ─────────────────────── */
const FEATURES = [
  {
    icon: <Fingerprint size={22} />,
    title: "Finger Heatmap",
    description:
      "A two-hand SVG diagram shows exactly which fingers are slowing you down — not just frequency, but error-weighted latency.",
  },
  {
    icon: <Activity size={22} />,
    title: "Keystroke Diagnostics",
    description:
      "Every keystroke timestamped to the microsecond. Category latency, backspace triggers, per-finger error rates.",
  },
  {
    icon: <Zap size={22} />,
    title: "AI Coach Summary",
    description:
      'Specific verdicts after every session: "You lose 4 seconds per session to left-pinky brackets."',
  },
  {
    icon: <BarChart3 size={22} />,
    title: "Progress Dashboard",
    description:
      "WPM over time, latency by category, practice streak heatmap, and a coaching log you can actually read.",
  },
  {
    icon: <Trophy size={22} />,
    title: "Offline Capable",
    description:
      "Installable PWA with offline fallback corpus. Your streak survives the airplane.",
  },
] as const;

/* ─── Integration badges ─────────────────────── */
const INTEGRATIONS = [
  { label: "Groq", description: "Primary AI" },
  { label: "Mistral", description: "Fallback AI" },
  { label: "Tavily", description: "Topic search" },
  { label: "Supabase", description: "Persistence" },
  { label: "Next.js 15", description: "Framework" },
] as const;

export function LandingPage() {
  useScrollReveal();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(true);

  function toggleMute() {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  }

  return (
    <div className="overflow-hidden">
      {/* ─── HERO ─────────────────────────────── */}
      <section
        className="relative min-h-[92vh] flex flex-col justify-center section-padding"
        aria-label="Hero"
      >
        {/* Subtle grid texture */}
        <div
          className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
          aria-hidden
        />

        <div className="container-main relative">
          {/* Eyebrow */}
          <div className="reveal mb-8 flex items-center gap-3">
            <span className="eyebrow">KairoKey v3</span>
            <span className="live-dot" aria-hidden />
            <span className="eyebrow">AI-Adaptive Typing</span>
          </div>

          {/* H1 */}
          <h1 className="hero-h1 reveal mb-6 max-w-5xl">
            Every keystroke,
            <br />
            <em className="italic">diagnosed.</em>
          </h1>

          {/* Sub-headline */}
          <p className="reveal text-xl text-muted-foreground max-w-2xl leading-relaxed mb-10 font-sans">
            KairoKey maps your fingers, times your hesitations, and gives you a
            specific AI verdict — not a generic score. The developer tool for
            typists who care about precision.
          </p>

          {/* CTAs */}
          <div className="reveal flex flex-col sm:flex-row gap-3">
            <Button size="lg" radius="default" asChild>
              <Link href="/test" id="hero-start-practicing">
                Start Practicing
                <ArrowRight size={15} aria-hidden />
              </Link>
            </Button>
            <Button variant="outline" size="lg" radius="default" asChild>
              <Link href="/dashboard" id="hero-view-dashboard">
                View Dashboard
              </Link>
            </Button>
          </div>

          {/* Inline stat strip */}
          <div className="reveal mt-14 flex flex-wrap gap-8">
            {[
              { label: "WPM avg improvement", value: "+18%" },
              { label: "Fingers tracked", value: "10" },
              { label: "AI providers", value: "Groq + Mistral" },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="stat-chip">{stat.value}</div>
                <div className="eyebrow mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── VIDEO SHOWCASE ───────────────────── */}
      <section
        className="section-padding border-t border-border"
        aria-labelledby="video-showcase-heading"
      >
        <div className="container-main">
          {/* Label */}
          <div className="reveal flex flex-col items-center text-center mb-10 gap-3">
            <span className="eyebrow">See it in action</span>
            <h2
              id="video-showcase-heading"
              className="page-h1 max-w-xl"
            >
              Watch the
              <br />
              <em className="italic">diagnosis.</em>
            </h2>
            <p className="text-muted-foreground font-sans text-base max-w-lg leading-relaxed">
              From keystroke telemetry to AI verdict — see exactly what
              KairoKey does in a single session.
            </p>
          </div>

          {/* Browser-chrome video frame */}
          <div className="reveal video-showcase-frame">
            {/* Ambient glow halo */}
            <div className="video-showcase-glow" aria-hidden />

            {/* The chrome wrapper */}
            <div className="video-showcase-chrome">
              {/* Browser top bar */}
              <div className="video-showcase-bar">
                <span className="video-dot" style={{ background: "#FF5F57" }} />
                <span className="video-dot" style={{ background: "#FEBC2E" }} />
                <span className="video-dot" style={{ background: "#28C840" }} />
                <span className="video-showcase-url">
                  <span className="live-dot" style={{ width: 6, height: 6 }} aria-hidden />
                  kairokey.app/test
                </span>
              </div>

              {/* Video + mute toggle */}
              <div className="video-showcase-video-wrap">
                <video
                  ref={videoRef}
                  id="hero-product-video"
                  src="https://res.cloudinary.com/dhnxkwbqd/video/upload/v1782556663/video_c7dhhm.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="video-showcase-video"
                  aria-label="KairoKey product demo — live typing session with AI coach feedback"
                />

                {/* Unmute pill */}
                <button
                  onClick={toggleMute}
                  className="video-mute-btn"
                  aria-label={isMuted ? "Unmute video" : "Mute video"}
                  title={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? (
                    /* Speaker off */
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      <line x1="23" y1="9" x2="17" y2="15"/>
                      <line x1="17" y1="9" x2="23" y2="15"/>
                    </svg>
                  ) : (
                    /* Speaker on */
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                    </svg>
                  )}
                  <span>{isMuted ? "Unmute" : "Mute"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS MARQUEE ────────────────────── */}
      <section
        className="border-y border-border py-4 overflow-hidden"
        aria-label="Statistics marquee"
      >
        <div
          className="flex gap-12 animate-marquee"
          style={{ width: "max-content" }}
          aria-hidden
        >
          {[...MARQUEE_STATS, ...MARQUEE_STATS].map((s, i) => (
            <div key={i} className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-sm font-semibold tabular-nums">
                {s.value}
              </span>
              <span className="text-xs text-muted-foreground uppercase tracking-widest">
                {s.label}
              </span>
              <span className="text-border text-lg" aria-hidden>
                ·
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ─── MODE SELECTOR ────────────────────── */}
      <section className="section-padding" aria-labelledby="modes-heading">
        <div className="container-main">
          <div className="mb-12">
            <p className="eyebrow reveal mb-3">Practice Modes</p>
            <h2
              id="modes-heading"
              className="page-h1 reveal max-w-2xl"
            >
              Six ways to get
              <br />
              faster.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODES.map((mode) => (
              <BorderGlow key={mode.id} className="hover-lift">
                <Link
                  href={mode.href}
                  id={`mode-card-${mode.id}`}
                  className="block border border-border bg-card rounded p-6 h-full transition-colors hover:border-border/80 focus-ring"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="text-muted-foreground">{mode.icon}</div>
                    <Badge variant={mode.badgeVariant}>{mode.badge}</Badge>
                  </div>
                  <h3 className="font-sans font-semibold text-base mb-2">
                    {mode.label}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {mode.description}
                  </p>
                  <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                    <span>Launch</span>
                    <ArrowRight size={11} aria-hidden />
                  </div>
                </Link>
              </BorderGlow>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─────────────────────────── */}
      <section
        className="section-padding border-t border-border bg-secondary/30"
        aria-labelledby="features-heading"
      >
        <div className="container-main">
          <div className="mb-12">
            <p className="eyebrow reveal mb-3">Built Different</p>
            <h2
              id="features-heading"
              className="page-h1 reveal max-w-2xl"
            >
              Diagnostic, not
              <br />
              decorative.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="reveal border border-border rounded bg-card p-6"
              >
                <div className="text-muted-foreground mb-4">{feature.icon}</div>
                <h3 className="font-sans font-semibold text-base mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── AI COACH PREVIEW ─────────────────── */}
      <section
        className="section-padding border-t border-border"
        aria-labelledby="coach-heading"
      >
        <div className="container-main">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="eyebrow reveal mb-4">AI Coach</p>
              <h2
                id="coach-heading"
                className="page-h1 reveal mb-6"
              >
                Your real
                <br />
                bottleneck.
              </h2>
              <p className="text-lg text-muted-foreground reveal leading-relaxed mb-8">
                After every session, Groq diagnoses your specific weak point —
                not a generic "Keep it up!" but a precise technical verdict.
              </p>
              <Button variant="outline" size="lg" asChild className="reveal">
                <Link href="/signup">Get Your First Verdict</Link>
              </Button>
            </div>

            {/* Mock coach card */}
            <div className="reveal code-block">
              <div className="flex items-center gap-2 mb-4 pb-4 border-b border-[--code-border]">
                <span className="live-dot" aria-hidden />
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                  AI Coach — Session #47
                </span>
              </div>
              <p className="font-display text-xl text-[--code-text] leading-relaxed mb-3">
                "Your left-pinky bracket characters{" "}
                <span className="text-[--syntax-keyword]">[</span> and{" "}
                <span className="text-[--syntax-keyword]">]</span> are costing
                you roughly{" "}
                <span className="text-[--syntax-number]">3.8s per session</span>
                ."
              </p>
              <p className="text-sm text-muted-foreground font-sans">
                Overall pace is solid at{" "}
                <span className="font-mono text-[--syntax-number]">94 WPM</span>
                . Your real ceiling right now isn&apos;t speed — it&apos;s
                pinky reach confidence. Drill{" "}
                <span className="font-mono text-[--syntax-string]">
                  [{`{`}({`<`}
                </span>{" "}
                specifically for 5 minutes.
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* ─── CTA SPOTLIGHT ────────────────────── */}
      <section
        className="section-padding border-t border-border"
        aria-labelledby="cta-heading"
      >
        <div className="container-main text-center">
          <p className="eyebrow reveal mb-6">Ready?</p>
          <h2
            id="cta-heading"
            className="hero-h1 reveal mb-8 text-center"
            style={{ fontSize: "clamp(2.5rem, 8vw, 7rem)" }}
          >
            Type with
            <br />
            <em className="italic">intent.</em>
          </h2>
          <div className="reveal flex flex-col sm:flex-row justify-center gap-3">
            <Button size="xl" asChild id="cta-signup">
              <Link href="/signup">
                Create Free Account
                <ArrowRight size={15} />
              </Link>
            </Button>
            <Button variant="ghost" size="xl" asChild id="cta-try-now">
              <Link href="/test">Try Without Account</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
