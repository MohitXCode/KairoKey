-- ============================================================
-- KairoKey — Migration v11: Fix leaderboard grouping bug
-- ============================================================
-- ROOT CAUSE ANALYSIS:
--
-- 1. GROUP BY (user_id, display_name): Two different user_ids always
--    produce separate rows, so this is NOT the merge cause.
--
-- 2. INNER JOIN profiles: If the 2nd account's profile row is missing
--    (trigger failed), that user is silently excluded from results.
--
-- 3. accuracy >= 70 filter: Sessions below 70% are dropped. If the
--    2nd account's session had low accuracy, it won't appear.
--
-- FIXES APPLIED:
-- a) Use LEFT JOIN profiles (fallback to Anonymous if no profile row)
-- b) Give anonymous users a unique suffix from user_id so they never
--    visually collide even if display_name is blank.
-- c) Lower minimum accuracy threshold to 60% (less aggressive filter).
-- d) Add a missing-profile safety net via LEFT JOIN.
-- ============================================================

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
    -- If profile is missing (LEFT JOIN miss), still show the user with a
    -- unique fallback name derived from their user_id prefix.
    COALESCE(
      NULLIF(p.display_name, ''),
      'User-' || SUBSTRING(ts.user_id::text, 1, 8)
    )                                                    AS display_name,
    MAX(ts.wpm)                                          AS best_wpm,
    ROUND(AVG(ts.accuracy)::numeric, 1)                  AS avg_accuracy,
    COUNT(ts.id)                                         AS session_count,
    ROW_NUMBER() OVER (ORDER BY MAX(ts.wpm) DESC)        AS rank
  FROM typing_sessions ts
  LEFT JOIN profiles p ON ts.user_id = p.user_id        -- LEFT JOIN: include even if profile row missing
  WHERE (p_mode IS NULL OR ts.mode = p_mode)
    AND ts.wpm > 0
    AND ts.accuracy >= 60   -- relaxed from 70% — less aggressive filter
  GROUP BY ts.user_id, p.display_name
  ORDER BY best_wpm DESC
  LIMIT 50;
$$;

-- Re-grant in case it was dropped
GRANT EXECUTE ON FUNCTION get_leaderboard(text) TO authenticated, anon;

-- ── DIAGNOSTIC: Run these in Supabase SQL Editor to debug ──────────
-- Check if both accounts have profiles:
--   SELECT user_id, display_name FROM profiles ORDER BY created_at DESC LIMIT 10;
--
-- Check if both accounts have saved sessions:
--   SELECT user_id, wpm, accuracy, mode, created_at FROM typing_sessions ORDER BY created_at DESC LIMIT 10;
--
-- Check why a user is excluded from leaderboard:
--   SELECT ts.user_id, ts.wpm, ts.accuracy, p.display_name
--   FROM typing_sessions ts LEFT JOIN profiles p ON ts.user_id = p.user_id
--   WHERE ts.wpm > 0 ORDER BY ts.created_at DESC LIMIT 20;

