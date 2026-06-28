-- ============================================================
-- KairoKey — Migration v4: Lessons & Certificate
-- Run in Supabase SQL Editor after 003_sprint2_quote_leaderboard.sql
-- ============================================================

-- ── 1. Add completed_lessons column to profiles ───────────────
-- JSONB array: [{ id: "home-row", wpm: 45, accuracy: 94, completedAt: "2024-01-01" }]
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS completed_lessons JSONB DEFAULT '[]'::jsonb;

-- ── 2. Index for fast lesson lookup ──────────────────────────
CREATE INDEX IF NOT EXISTS idx_profiles_completed_lessons
  ON profiles USING GIN (completed_lessons);

-- ── 3. RLS — users can update their own lesson progress ───────
-- (profiles table already has RLS; UPDATE policy should already cover this column)
-- No additional policies needed since UPDATE is already granted to authenticated users
-- for their own profile.

-- ── 4. Add 'lesson' to typing_sessions mode constraint ───────
ALTER TABLE typing_sessions
  DROP CONSTRAINT IF EXISTS typing_sessions_mode_check;

ALTER TABLE typing_sessions
  ADD CONSTRAINT typing_sessions_mode_check
  CHECK (mode IN (
    'code', 'academic', 'casual', 'syntax', 'custom',
    'topic', 'interview', 'compose', 'ghost', 'quote', 'lesson'
  ));
