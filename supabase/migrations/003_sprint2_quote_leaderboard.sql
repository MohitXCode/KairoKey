-- ============================================================
-- KairoKey — Migration v3: Sprint 2 (Quote mode + Leaderboard)
-- Run in Supabase SQL Editor after 002_streak_personal_bests.sql
-- ============================================================

-- ── 1. Add 'quote' to typing_sessions mode constraint ─────────
ALTER TABLE typing_sessions
  DROP CONSTRAINT IF EXISTS typing_sessions_mode_check;

ALTER TABLE typing_sessions
  ADD CONSTRAINT typing_sessions_mode_check
  CHECK (mode IN ('code', 'academic', 'casual', 'syntax', 'custom', 'topic', 'interview', 'compose', 'ghost', 'quote'));

-- ── 2. Add 'quote' to ghost_sessions mode constraint ─────────
ALTER TABLE ghost_sessions
  DROP CONSTRAINT IF EXISTS ghost_sessions_mode_check;

ALTER TABLE ghost_sessions
  ADD CONSTRAINT ghost_sessions_mode_check
  CHECK (mode IN ('code', 'academic', 'casual', 'syntax', 'custom', 'topic', 'interview', 'compose', 'quote'));

-- ── 3. Leaderboard function (SECURITY DEFINER bypasses RLS) ──
-- Returns top 50 users by best WPM, optionally filtered by mode.
-- Each user appears once (their best WPM across all sessions or
-- their best WPM in the specific mode if p_mode is not null).
CREATE OR REPLACE FUNCTION get_leaderboard(p_mode text DEFAULT NULL)
RETURNS TABLE(
  display_name  text,
  best_wpm      numeric,
  avg_accuracy  numeric,
  session_count bigint,
  rank          bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(NULLIF(p.display_name, ''), 'Anonymous') AS display_name,
    MAX(ts.wpm)                                         AS best_wpm,
    ROUND(AVG(ts.accuracy)::numeric, 1)                 AS avg_accuracy,
    COUNT(ts.id)                                        AS session_count,
    ROW_NUMBER() OVER (ORDER BY MAX(ts.wpm) DESC)       AS rank
  FROM typing_sessions ts
  JOIN profiles p ON ts.user_id = p.user_id
  WHERE (p_mode IS NULL OR ts.mode = p_mode)
    AND ts.wpm > 0
    AND ts.accuracy >= 70   -- filter out junk/incomplete sessions
  GROUP BY ts.user_id, p.display_name
  ORDER BY best_wpm DESC
  LIMIT 50;
$$;

-- Grant execute to authenticated and anon roles so the leaderboard
-- is publicly viewable (no login required).
GRANT EXECUTE ON FUNCTION get_leaderboard(text) TO authenticated, anon;
