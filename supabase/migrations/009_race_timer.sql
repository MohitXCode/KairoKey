-- ============================================================
-- KairoKey — Migration 009: Race Timer Mode
-- Run in Supabase SQL Editor after 008_exam.sql
-- ============================================================

-- Add timer_seconds to race_rooms.
-- NULL  = passage-completion mode (finish the text first to win).
-- > 0   = timed mode (race ends after this many seconds; winner is highest WPM).
ALTER TABLE race_rooms
  ADD COLUMN IF NOT EXISTS timer_seconds INTEGER DEFAULT NULL;

COMMENT ON COLUMN race_rooms.timer_seconds IS
  'If set, the race ends after this many seconds. NULL means passage-completion mode.';
