-- ============================================================
-- KairoKey — Migration v2: Streak system + Personal Bests
-- Run in Supabase SQL Editor after 001_initial_schema.sql
-- ============================================================

-- ── Streak columns on profiles ────────────────────────────────
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS current_streak    INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak    INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_practice_date DATE;

-- ── Personal bests per mode (stored as JSON object) ──────────
-- Format: { "code": 87.5, "topic": 65.0, "interview": 72.3, ... }
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS personal_bests JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Index on personal_bests for potential future leaderboard queries
CREATE INDEX IF NOT EXISTS profiles_pb_idx ON profiles USING gin(personal_bests);

COMMENT ON COLUMN profiles.current_streak    IS 'Consecutive days with at least one completed session';
COMMENT ON COLUMN profiles.longest_streak    IS 'All-time longest streak in days';
COMMENT ON COLUMN profiles.last_practice_date IS 'UTC date of the most recent session (for streak logic)';
COMMENT ON COLUMN profiles.personal_bests    IS 'Per-mode best WPM: { "code": 87.5, "topic": 65.0 }';
