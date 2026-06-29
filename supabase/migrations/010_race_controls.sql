-- ============================================================
-- KairoKey — Migration 010: Race Pause/Resume + Custom Topics
-- Run in Supabase SQL Editor after 009_race_timer.sql
-- ============================================================

-- Drop the existing status CHECK so we can add 'paused'
ALTER TABLE race_rooms
  DROP CONSTRAINT IF EXISTS race_rooms_status_check;

-- Re-add it with 'paused' included
ALTER TABLE race_rooms
  ADD CONSTRAINT race_rooms_status_check
  CHECK (status IN ('waiting', 'countdown', 'active', 'paused', 'finished'));

-- Track when the race was paused (null = not currently paused)
ALTER TABLE race_rooms
  ADD COLUMN IF NOT EXISTS paused_at TIMESTAMPTZ DEFAULT NULL;

-- Accumulated pause time in milliseconds (sum of all past pauses)
ALTER TABLE race_rooms
  ADD COLUMN IF NOT EXISTS pause_total_ms BIGINT NOT NULL DEFAULT 0;

-- Optional topic for AI-generated passage
ALTER TABLE race_rooms
  ADD COLUMN IF NOT EXISTS topic TEXT DEFAULT NULL;

COMMENT ON COLUMN race_rooms.paused_at      IS 'Timestamp when the current pause started. NULL if not paused.';
COMMENT ON COLUMN race_rooms.pause_total_ms IS 'Total accumulated pause time in milliseconds (excluding current pause).';
COMMENT ON COLUMN race_rooms.topic          IS 'Custom topic used for AI passage generation. NULL = random topic.';
