-- Migration 007: Sub-chapter progress tracking for The Path (100 × 10 lessons)
-- Run in Supabase SQL editor

-- ── 1. Add sub-chapter columns to curriculum_progress ────────────────────────

ALTER TABLE curriculum_progress
  ADD COLUMN IF NOT EXISTS sub_chapter_attempts JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS unlocked_subs        JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ── 2. Add sub_chapter column to typing_sessions ─────────────────────────────
ALTER TABLE typing_sessions
  ADD COLUMN IF NOT EXISTS curriculum_sub INT;

-- ── 3. Index for fast sub-chapter content lookup ─────────────────────────────
-- We extend curriculum_content to also store sub-chapter content.
-- sub = NULL means it belongs to the parent chapter (existing rows).
-- sub = 1..10 means it belongs to a specific sub-chapter.

ALTER TABLE curriculum_content
  ADD COLUMN IF NOT EXISTS sub INT CHECK (sub BETWEEN 1 AND 10);

-- Existing rows have sub = NULL (parent chapter content — unchanged behaviour)
-- New sub-chapter content rows have sub = 1..10

-- Add a covering index for sub-chapter lookups
CREATE INDEX IF NOT EXISTS idx_curriculum_content_sub
  ON curriculum_content (chapter, sub, difficulty)
  WHERE sub IS NOT NULL;

-- ── 4. Comments ──────────────────────────────────────────────────────────────

COMMENT ON COLUMN curriculum_progress.sub_chapter_attempts IS
  'JSONB keyed by chapter (string) → sub (string) → array of attempt records.
   Example: { "1": { "1": [{wpm,accuracy,cleared,attempted_at}], "2": [] } }';

COMMENT ON COLUMN curriculum_progress.unlocked_subs IS
  'JSONB keyed by chapter (string) → array of unlocked sub numbers.
   Chapter 1 is pre-seeded with [1] (first sub always unlocked when chapter unlocked).
   Example: { "1": [1, 2, 3], "2": [1] }';

COMMENT ON COLUMN curriculum_content.sub IS
  'NULL = parent-chapter content (original behaviour).
   1-10 = sub-chapter content for the given sub lesson within the chapter.';
