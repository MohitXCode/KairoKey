-- ============================================================
-- KairoKey — Migration v6: Replace "college" persona with "office"
-- Run in Supabase SQL Editor after 005_race_rooms.sql
-- ============================================================

-- ── 1. Migrate existing college rows → office ─────────────────
UPDATE profiles
  SET persona = 'office'
  WHERE persona = 'college';

UPDATE typing_sessions
  SET persona = 'office'
  WHERE persona = 'college';

-- ── 2. Drop old persona check constraints ─────────────────────
ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_persona_check;

ALTER TABLE typing_sessions
  DROP CONSTRAINT IF EXISTS typing_sessions_persona_check;

-- ── 3. Add updated persona constraint (office replaces college) ─
ALTER TABLE profiles
  ADD CONSTRAINT profiles_persona_check
  CHECK (persona IN ('coder', 'office', 'school'));

ALTER TABLE typing_sessions
  ADD CONSTRAINT typing_sessions_persona_check
  CHECK (persona IN ('coder', 'office', 'school'));

-- ── 4. Add 'office' to typing_sessions mode constraint ────────
--       (office is now a corpus generation mode, like academic)
ALTER TABLE typing_sessions
  DROP CONSTRAINT IF EXISTS typing_sessions_mode_check;

ALTER TABLE typing_sessions
  ADD CONSTRAINT typing_sessions_mode_check
  CHECK (mode IN (
    'code', 'academic', 'casual', 'syntax', 'custom',
    'topic', 'interview', 'compose', 'quote', 'lesson', 'office'
  ));
