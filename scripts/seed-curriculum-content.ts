#!/usr/bin/env tsx
/**
 * scripts/seed-curriculum-content.ts
 *
 * One-time seed script: pre-generates AI content for The Path curriculum.
 * Generates VARIATIONS_PER_SLOT variations × 100 chapters × 3 difficulties = ~1,500 rows.
 *
 * Usage (run once at deploy time):
 *   npx tsx scripts/seed-curriculum-content.ts
 *
 * Requirements:
 *   - SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment
 *   - GROQ_API_KEY or MISTRAL_API_KEY in environment
 *
 * NEVER expose this script as a runtime API route.
 * NEVER call with ANON key — uses SERVICE_ROLE_KEY for write access.
 *
 * Chapter 97 is SKIPPED — it's generated live per-user from adaptive data.
 * Boss chapters (10,20,...100) generate only 'boss' difficulty, not easy/medium/hard.
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { CurriculumDifficulty } from "../lib/supabase/types";
import { CHAPTERS } from "../lib/curriculum/chapters";
import { buildPrompt, lengthTarget } from "../lib/curriculum/prompts";
import { BOSS_CHAPTERS } from "../lib/curriculum/gates";

// ── Load .env.local (tsx doesn't auto-load it) ────────────────────────────
try {
  const envPath = resolve(process.cwd(), ".env.local");
  const lines = readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key   = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim();
    // Don't override vars already set in the environment
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
  console.log("✅ Loaded .env.local");
} catch {
  console.warn("⚠  .env.local not found — relying on existing environment variables");
}

// ── Config ─────────────────────────────────────────────────────────────────
const SUPABASE_URL            = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GROQ_API_KEY            = process.env.GROQ_API_KEY;
const MISTRAL_API_KEY         = process.env.MISTRAL_API_KEY;

const VARIATIONS_PER_SLOT = 5;   // 5 variations per chapter × difficulty
const BATCH_SIZE          = 10;  // rows per DB insert
const DELAY_MS            = 800; // ms between AI calls (stay under rate limit)

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
if (!GROQ_API_KEY && !MISTRAL_API_KEY) {
  console.error("❌ Missing GROQ_API_KEY or MISTRAL_API_KEY");
  process.exit(1);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) as any;

// ── Simple AI caller (Groq primary, Mistral fallback) ──────────────────────
async function callAI(system: string, user: string): Promise<string | null> {
  // Try Groq first
  if (GROQ_API_KEY) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model:       "llama-3.1-8b-instant",
          messages:    [{ role: "system", content: system }, { role: "user", content: user }],
          max_tokens:  600,
          temperature: 0.95,
        }),
      });
      if (res.ok) {
        const data = await res.json() as { choices: { message: { content: string } }[] };
        return data.choices[0]?.message?.content?.trim() ?? null;
      }
    } catch (e) {
      console.warn("Groq call failed:", e);
    }
  }

  // Mistral fallback
  if (MISTRAL_API_KEY) {
    try {
      const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${MISTRAL_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model:       "mistral-small-latest",
          messages:    [{ role: "system", content: system }, { role: "user", content: user }],
          max_tokens:  600,
          temperature: 0.95,
        }),
      });
      if (res.ok) {
        const data = await res.json() as { choices: { message: { content: string } }[] };
        return data.choices[0]?.message?.content?.trim() ?? null;
      }
    } catch (e) {
      console.warn("Mistral call failed:", e);
    }
  }

  return null;
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

// ── Main seed logic ────────────────────────────────────────────────────────
async function seed() {
  console.log("🌱 KairoKey Curriculum Seed Script");
  console.log(`   Chapters: ${CHAPTERS.length} | Variations: ${VARIATIONS_PER_SLOT}`);
  console.log("─".repeat(60));

  // Check existing count
  const { count: existingCount } = await supabase
    .from("curriculum_content")
    .select("*", { count: "exact", head: true });

  console.log(`   Existing rows in DB: ${existingCount ?? 0}`);

  let generated = 0;
  let failed    = 0;
  const batch: {
    unit: number; chapter: number;
    difficulty: CurriculumDifficulty; content_text: string;
  }[] = [];

  const flushBatch = async () => {
    if (batch.length === 0) return;
    const { error } = await supabase.from("curriculum_content").insert(batch);
    if (error) {
      console.error(`  ❌ Batch insert failed: ${error.message}`);
      failed += batch.length;
    } else {
      generated += batch.length;
    }
    batch.length = 0;
  };

  for (const ch of CHAPTERS) {
    // Skip Chapter 97 (adaptive, live per-user)
    if (ch.chapter === 97) {
      console.log(`  ⏭  Ch97 — skipped (adaptive, generated live)`);
      continue;
    }

    // Boss chapters: only 'boss' difficulty
    const difficulties: CurriculumDifficulty[] = BOSS_CHAPTERS.has(ch.chapter)
      ? ["boss"]
      : ["easy", "medium", "hard"];

    for (const diff of difficulties) {
      const lTarget = lengthTarget(ch.unit, diff);
      const msgs    = buildPrompt({
        chapter_number: ch.chapter,
        unit:           ch.unit,
        focus_chars:    ch.focus_chars,
        difficulty:     diff,
        length_target:  lTarget,
      });

      process.stdout.write(`  Ch${String(ch.chapter).padStart(3)} [${diff.padEnd(6)}] generating ${VARIATIONS_PER_SLOT}x ... `);

      for (let v = 0; v < VARIATIONS_PER_SLOT; v++) {
        // Add variety seed so AI doesn't repeat the same content
        const seededUser = `${msgs.user} [variety:${Math.random().toString(36).slice(2, 8)}]`;
        const text = await callAI(msgs.system, seededUser);

        if (text && text.length > 5) {
          batch.push({ unit: ch.unit, chapter: ch.chapter, difficulty: diff, content_text: text });
        } else {
          console.warn(`\n  ⚠  Ch${ch.chapter}/${diff} variation ${v + 1}: empty response`);
          failed++;
        }

        await sleep(DELAY_MS);

        if (batch.length >= BATCH_SIZE) await flushBatch();
      }

      console.log("✓");
    }
  }

  // Flush remaining
  await flushBatch();

  console.log("─".repeat(60));
  console.log(`✅ Done. Generated: ${generated} | Failed: ${failed}`);
  console.log(`   Total rows now in DB: ~${(existingCount ?? 0) + generated}`);
}

seed().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
