-- Migration 006: Curriculum "The Path" — 100-chapter structured learning
-- Run in Supabase SQL editor or via supabase db push

-- ── 1. curriculum_progress (per-user state) ─────────────────────────────
CREATE TABLE IF NOT EXISTS curriculum_progress (
  user_id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_chapter    INT NOT NULL DEFAULT 1 CHECK (current_chapter BETWEEN 1 AND 100),
  unlocked_chapters  INT[] NOT NULL DEFAULT '{1}',
  chapter_attempts   JSONB NOT NULL DEFAULT '{}',
  graduated_at       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE curriculum_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own curriculum progress"
  ON curriculum_progress
  FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ── 2. curriculum_content (shared AI-pre-generated pool) ─────────────────
CREATE TABLE IF NOT EXISTS curriculum_content (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit         INT NOT NULL CHECK (unit BETWEEN 1 AND 10),
  chapter      INT NOT NULL CHECK (chapter BETWEEN 1 AND 100),
  difficulty   TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard', 'boss')),
  content_text TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast lookup by chapter + difficulty (the hot query path)
CREATE INDEX IF NOT EXISTS idx_curriculum_content_chapter_diff
  ON curriculum_content (chapter, difficulty);

ALTER TABLE curriculum_content ENABLE ROW LEVEL SECURITY;

-- Authenticated users may READ (seed script writes via service role only)
CREATE POLICY "Authenticated users read curriculum content"
  ON curriculum_content
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- NO INSERT/UPDATE/DELETE policy for regular users.
-- Only service role (seed script) can write: supabase.from('curriculum_content').insert(...)
-- using SUPABASE_SERVICE_ROLE_KEY.

-- ── 3. typing_sessions: add curriculum_chapter column ───────────────────
ALTER TABLE typing_sessions
  ADD COLUMN IF NOT EXISTS curriculum_chapter INT;

-- ── Helpful comments ─────────────────────────────────────────────────────
COMMENT ON TABLE curriculum_progress IS
  'Tracks each user''s position and attempt history in The Path (100-chapter curriculum).';

COMMENT ON COLUMN curriculum_progress.chapter_attempts IS
  'JSONB keyed by chapter number (as string). Each value is an array of attempt objects:
   [{ difficulty, wpm, accuracy, keyboard_fallback_used, attempted_at }]';

COMMENT ON TABLE curriculum_content IS
  'Pre-generated AI content pool for The Path. Populated by scripts/seed-curriculum-content.ts
   at deploy time. Never written to by user-facing routes. Service role only for writes.';

COMMENT ON COLUMN typing_sessions.curriculum_chapter IS
  'NULL for all non-curriculum sessions. Populated when a session originates from The Path.';
