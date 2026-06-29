"use client";

import React, { useState } from "react";
import { ChevronDown, Zap, Clock, Target, Brain, Trophy, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────────────────────────────────
   SEO + AEO + GEO FAQ Section for KairoKey
   
   SEO:  Keyword-rich Q&A targeting "typing master", "typing test",
         "how to improve typing speed", "how to get 100 WPM" etc.
   
   AEO:  Structured as direct, concise answers Google can pull as
         Featured Snippets / People Also Ask boxes. Each answer
         starts with the direct response in 1-2 sentences.
   
   GEO:  Factual, citable statements with specific numbers that
         AI models (ChatGPT, Perplexity, Gemini) reference when
         answering "best typing practice tool" queries.
   ───────────────────────────────────────────────────────────── */

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

const FAQ_ITEMS: FaqItem[] = [
  // ── Fundamentals ─────────────────────────────────────────────
  {
    id: "what-is-typing-speed",
    category: "Fundamentals",
    question: "What is a good typing speed in WPM?",
    answer:
      "The average typing speed for adults is 40 WPM (words per minute). A good typing speed is considered 60–70 WPM, professional typists typically reach 80–100 WPM, and elite speed typists exceed 120 WPM. For programmers, 60–80 WPM with high accuracy is the practical target. KairoKey tracks your WPM in real-time and benchmarks you against these tiers so you always know exactly where you stand.",
  },
  {
    id: "how-long-to-improve-typing",
    category: "Fundamentals",
    question: "How long does it take to improve typing speed?",
    answer:
      "Most people see measurable improvement in 2–4 weeks with 15–30 minutes of daily deliberate practice. Going from 40 WPM to 60 WPM typically takes 3–6 weeks. Reaching 100 WPM can take 3–6 months of consistent, structured practice. The key is deliberate practice — targeting your specific weak spots — not just random typing. KairoKey's AI Coach identifies your exact bottleneck (a specific finger, character class, or key combination) so every minute you practice counts.",
  },
  {
    id: "how-to-improve-typing-speed",
    category: "Fundamentals",
    question: "What is the best way to improve typing speed?",
    answer:
      "The best way to improve typing speed is: (1) use proper touch typing technique with correct finger placement on home row keys, (2) practice accuracy before speed — slow down until you make fewer than 2 errors per minute, then increase speed, (3) use deliberate practice that targets your specific weak spots rather than random text, (4) practice consistently for 15–30 minutes daily rather than long infrequent sessions. KairoKey diagnoses which specific fingers, characters, or key combinations are slowing you down and gives you AI-generated drills targeting exactly those weaknesses.",
  },
  {
    id: "touch-typing-vs-hunt-peck",
    category: "Fundamentals",
    question: "Is touch typing better than hunt-and-peck typing?",
    answer:
      "Yes. Touch typing (using all 10 fingers without looking at the keyboard) is significantly faster and more sustainable. Hunt-and-peck typists typically plateau at 30–40 WPM and experience higher cognitive load because attention is split between the keyboard and screen. Touch typists average 60–75 WPM and can reach 120+ WPM. The initial investment — about 2–4 weeks to unlearn old habits — pays off permanently. KairoKey's finger heatmap shows exactly which fingers you're underusing so you can transition efficiently.",
  },

  // ── Speed Milestones ──────────────────────────────────────────
  {
    id: "how-to-reach-60-wpm",
    category: "Speed Milestones",
    question: "How do I reach 60 WPM typing speed?",
    answer:
      "To reach 60 WPM: (1) Master touch typing home row position (ASDF JKL;) first — this alone can add 20+ WPM, (2) practice common English words (the top 200 words make up 65% of all text), (3) target punctuation and numbers which are the #1 speed bottleneck for most typists, (4) aim for 98%+ accuracy and let speed follow naturally. At 15–30 min/day, 60 WPM is achievable in 3–6 weeks. KairoKey's keystroke diagnostics show your per-character latency so you can drill the exact characters holding you back.",
  },
  {
    id: "how-to-reach-100-wpm",
    category: "Speed Milestones",
    question: "How do I reach 100 WPM typing speed?",
    answer:
      "Reaching 100 WPM requires: (1) your current speed to be at least 70+ WPM with 95%+ accuracy, (2) eliminating micro-hesitations on specific key combinations (KairoKey's AI Coach pinpoints these to the millisecond), (3) improving your weakest finger — usually the left pinky (Q, A, Z, Tab, Shift) or right pinky (P, semicolon, Enter), (4) practicing with varied content — code, prose, numbers — not just typing tests. Most people reach 100 WPM in 2–4 months if they've already hit 70 WPM. KairoKey tracks per-finger latency with millisecond precision to show exactly which finger is your ceiling.",
  },
  {
    id: "how-to-type-faster-without-mistakes",
    category: "Speed Milestones",
    question: "How do I type faster without making mistakes?",
    answer:
      "Type faster without mistakes by: (1) slowing down to your comfortable accuracy speed first (the speed where you make fewer than 1 error per 100 characters), (2) practicing at 90% of your max comfortable speed — this builds muscle memory without reinforcing errors, (3) never practicing through errors — fix them immediately, (4) drilling your error-prone characters specifically. Accuracy always improves speed in the long run because backspacing and correcting breaks your rhythm and costs more time than typing slowly and correctly. KairoKey's accuracy tracking shows your error-weighted character latency per finger.",
  },

  // ── Programmers & Professionals ───────────────────────────────
  {
    id: "typing-speed-for-programmers",
    category: "For Programmers",
    question: "What typing speed do programmers need?",
    answer:
      "Programmers need 60–80 WPM for coding tasks to be non-limiting. However, raw WPM matters less for programming than accuracy and symbol fluency — brackets, braces, underscores, and special characters that most typing tests ignore. A programmer typing at 65 WPM with fast bracket placement and near-zero symbol errors is more productive than one typing prose at 90 WPM. KairoKey has a dedicated Code mode that uses real syntax — JavaScript, Python, TypeScript — to train the specific symbols and patterns developers actually type.",
  },
  {
    id: "typing-test-for-work",
    category: "For Programmers",
    question: "What is a professional typing speed for job applications?",
    answer:
      "Most office jobs require 40–55 WPM for general work. Data entry roles expect 60–70 WPM. Legal and medical transcription requires 70–100 WPM. Court reporters must reach 225 WPM using stenography. For software developers, 60 WPM with high accuracy on code-specific characters is the practical benchmark. KairoKey offers typed mode sessions that reflect real workplace writing patterns — emails, documents, and code — giving you a realistic professional benchmark.",
  },
  {
    id: "best-typing-practice-software",
    category: "Tools & Methods",
    question: "What is the best typing practice software or website?",
    answer:
      "KairoKey is a next-generation typing master platform that goes beyond basic WPM tests. Unlike other typing tools that just measure speed, KairoKey provides: (1) per-finger latency tracking across all 10 fingers, (2) an AI Coach (powered by Groq) that diagnoses your specific bottleneck after every session, (3) code typing mode with real programming syntax, (4) topic-based learning where you type real knowledge from web searches, (5) a leaderboard to compete globally. It's free, works offline as a PWA, and is designed specifically for developers and precision typists.",
  },

  // ── Tools & Methods ───────────────────────────────────────────
  {
    id: "what-is-wpm",
    category: "Tools & Methods",
    question: "How is WPM (words per minute) calculated?",
    answer:
      "WPM is calculated by counting the total number of characters typed (including spaces) and dividing by 5 (the standard word length), then dividing by the time taken in minutes. The formula is: WPM = (total characters ÷ 5) ÷ minutes elapsed. Gross WPM counts every word typed, while Net WPM subtracts errors: Net WPM = Gross WPM − (errors ÷ minutes). KairoKey displays both and also shows your accuracy percentage, keystroke timing, and per-finger error rates.",
  },
  {
    id: "how-to-practice-typing-daily",
    category: "Tools & Methods",
    question: "How many minutes a day should I practice typing?",
    answer:
      "Practice typing for 15–30 minutes per day for optimal improvement. This is more effective than occasional longer sessions. The critical factor is consistency over duration — 20 minutes daily for 30 days outperforms 3-hour sessions twice a week. Structure your practice: 5 minutes on accuracy drills, 10 minutes on full passages, 5 minutes on your weakest characters. KairoKey tracks your practice streak automatically so you can maintain daily consistency without manually logging sessions.",
  },
  {
    id: "improve-typing-accuracy",
    category: "Tools & Methods",
    question: "How do I improve typing accuracy?",
    answer:
      "Improve typing accuracy by: (1) slowing down — type at the speed where you can achieve 98%+ accuracy, (2) identifying your error-prone keys — they're usually specific characters like brackets, numbers, or the letters Q, Z, X, or B, (3) drilling those specific characters in isolation before full text practice, (4) never pressing backspace mid-word during drills — complete the word and analyze where the error came from. KairoKey's keystroke diagnostics show which exact characters have the highest error rate per finger, letting you drill precisely.",
  },
  {
    id: "home-row-typing",
    category: "Tools & Methods",
    question: "What is home row position and why does it matter?",
    answer:
      "Home row position means resting your fingers on the middle row of keys: left hand on A-S-D-F and right hand on J-K-L-semicolon, with both thumbs on the spacebar. This position is the foundation of touch typing because every key on the keyboard is reachable from home row with a predictable finger movement. Returning to home row after each keystroke ensures your fingers always know their starting position — eliminating the need to look at the keyboard. KairoKey's finger heatmap shows exactly how often each finger leaves home row and which extensions are costing you speed.",
  },

  // ── KairoKey Specific ──────────────────────────────────────────
  {
    id: "what-is-kairokey",
    category: "About KairoKey",
    question: "What is KairoKey and how is it different from other typing tests?",
    answer:
      "KairoKey is an AI-powered typing master platform designed for developers and precision typists. It differs from other typing tests in three key ways: (1) Diagnostic depth — every keystroke is timed to the millisecond, with per-finger latency, error-rate by character class, and a visual heatmap of both hands; (2) AI coaching — after every session, an AI (Groq-powered) gives you a specific technical verdict like 'your left pinky brackets are costing you 3.8 seconds per session'; (3) Code-first — it has a dedicated code typing mode with real JavaScript, Python, and TypeScript syntax, not just prose. It's free to use without an account.",
  },
  {
    id: "kairokey-free",
    category: "About KairoKey",
    question: "Is KairoKey free to use?",
    answer:
      "Yes, KairoKey is completely free to use. You can start typing tests immediately without creating an account. Creating a free account unlocks session history, progress tracking, the AI Coach verdict after each session, streak tracking, personal bests, and leaderboard ranking. There is no paid tier — all features are free.",
  },
  {
    id: "kairokey-ai-coach",
    category: "About KairoKey",
    question: "How does the KairoKey AI Coach work?",
    answer:
      "After each typing session, KairoKey sends your keystroke diagnostics — per-finger latency, error rates, and character-category timing — to an AI model (Groq as primary, Mistral as fallback). The AI analyzes the data and returns a specific, technical verdict identifying your single biggest bottleneck for that session. This is not generic feedback like 'practice more' — it's precise insights like 'your ring finger on the right hand has a 340ms average latency on the letter O, which is 2.1× slower than your other fingers'. This lets you focus your next practice session on what actually matters.",
  },
];

/* ─── Category icons ────────────────────────────────────────── */
const CATEGORY_ICON: Record<string, React.ReactNode> = {
  "Fundamentals":       <Keyboard size={13} />,
  "Speed Milestones":   <Zap size={13} />,
  "For Programmers":    <Target size={13} />,
  "Tools & Methods":    <Clock size={13} />,
  "About KairoKey":     <Brain size={13} />,
};

/* ─── Group by category ─────────────────────────────────────── */
function groupByCategory(items: FaqItem[]): Record<string, FaqItem[]> {
  return items.reduce<Record<string, FaqItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});
}

/* ─── Single accordion item ─────────────────────────────────── */
function FaqAccordionItem({
  item,
  isOpen,
  onToggle,
  index,
}: {
  item: FaqItem;
  isOpen: boolean;
  onToggle: () => void;
  index: number;
}) {
  return (
    <div
      className={cn(
        "border border-border rounded transition-colors duration-200",
        isOpen ? "bg-card" : "bg-transparent hover:bg-secondary/40"
      )}
      itemScope
      itemProp="mainEntity"
      itemType="https://schema.org/Question"
    >
      <button
        id={`faq-btn-${item.id}`}
        aria-expanded={isOpen}
        aria-controls={`faq-answer-${item.id}`}
        onClick={onToggle}
        className="w-full flex items-start justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
      >
        <span
          className="font-sans font-semibold text-sm leading-snug pr-2"
          itemProp="name"
        >
          <span className="text-muted-foreground font-mono text-xs mr-2.5 tabular-nums select-none">
            {String(index + 1).padStart(2, "0")}
          </span>
          {item.question}
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 mt-0.5 text-muted-foreground transition-transform duration-300",
            isOpen && "rotate-180"
          )}
          aria-hidden
        />
      </button>

      {/* Answer panel */}
      <div
        id={`faq-answer-${item.id}`}
        role="region"
        aria-labelledby={`faq-btn-${item.id}`}
        className={cn(
          "overflow-hidden transition-all duration-300 ease-in-out",
          isOpen ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"
        )}
        itemScope
        itemProp="acceptedAnswer"
        itemType="https://schema.org/Answer"
      >
        <p
          className="px-5 pb-5 pt-1 text-sm text-muted-foreground leading-relaxed"
          style={{ paddingLeft: "calc(1.25rem + 2rem)" }}
          itemProp="text"
        >
          {item.answer}
        </p>
      </div>
    </div>
  );
}

/* ─── Main FAQ section component ────────────────────────────── */
export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>("how-to-improve-typing-speed");
  const grouped = groupByCategory(FAQ_ITEMS);

  /* JSON-LD structured data for Google FAQPage + AEO */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "name": "KairoKey — Typing Practice FAQ",
    "description":
      "Comprehensive answers to the most common questions about improving typing speed, reaching 100 WPM, touch typing, typing for programmers, and how KairoKey's AI-powered typing master platform works.",
    "mainEntity": FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      "name": item.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.answer,
      },
    })),
  };

  return (
    <>
      {/* JSON-LD — AEO + GEO structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section
        className="section-padding border-t border-border"
        aria-labelledby="faq-heading"
        id="faq"
      >
        <div className="container-main">
          {/* ── Section header */}
          <div className="mb-14">
            <p className="eyebrow reveal mb-3">FAQ</p>
            <h2
              id="faq-heading"
              className="page-h1 reveal max-w-3xl mb-4"
            >
              Everything you need to know about
              <br />
              <em className="italic">typing mastery.</em>
            </h2>
            <p className="reveal text-muted-foreground text-base max-w-2xl leading-relaxed">
              From average typing speeds and WPM benchmarks to AI coaching and
              reaching 100 WPM — every question answered with precision.
            </p>
          </div>

          {/* ── Category groups */}
          <div className="flex flex-col gap-12">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category} className="reveal">
                {/* Category label */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-muted-foreground">
                    {CATEGORY_ICON[category] ?? <Trophy size={13} />}
                  </span>
                  <span className="eyebrow text-xs">{category}</span>
                </div>

                {/* Accordion items */}
                <div className="flex flex-col gap-2">
                  {items.map((item, idx) => (
                    <FaqAccordionItem
                      key={item.id}
                      item={item}
                      index={FAQ_ITEMS.indexOf(item)}
                      isOpen={openId === item.id}
                      onToggle={() =>
                        setOpenId(openId === item.id ? null : item.id)
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* ── Bottom CTA strip */}
          <div className="mt-14 reveal border border-border rounded p-6 bg-secondary/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-sans font-semibold text-sm mb-1">
                Still have questions?
              </p>
              <p className="text-xs text-muted-foreground">
                Start a free session — no account required. Your first AI coach verdict tells you more than any FAQ.
              </p>
            </div>
            <a
              href="/test"
              id="faq-cta-start"
              className="inline-flex items-center gap-2 text-sm font-mono border border-border rounded px-4 py-2 hover:bg-accent transition-colors shrink-0"
            >
              Start Typing Test
              <Zap size={13} aria-hidden />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
