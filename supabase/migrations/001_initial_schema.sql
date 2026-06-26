-- ============================================================
-- KairoKey — Supabase SQL Migrations (v1)
-- Run in Supabase SQL Editor or via CLI
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE: profiles
-- Stores user persona and display preferences
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  user_id     UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  persona     TEXT NOT NULL DEFAULT 'coder' CHECK (persona IN ('coder', 'college', 'school')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own profile"
  ON profiles FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update updated_at on profile changes
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TABLE: typing_sessions
-- Stores every completed typing session with full diagnostics
-- ============================================================
CREATE TABLE IF NOT EXISTS typing_sessions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode             TEXT NOT NULL CHECK (mode IN ('code', 'academic', 'casual', 'syntax', 'custom', 'topic', 'interview', 'compose', 'ghost')),
  persona          TEXT NOT NULL DEFAULT 'coder' CHECK (persona IN ('coder', 'college', 'school')),
  wpm              NUMERIC(6,2) NOT NULL,
  accuracy         NUMERIC(5,2) NOT NULL CHECK (accuracy >= 0 AND accuracy <= 100),
  duration_ms      INTEGER NOT NULL,
  char_count       INTEGER NOT NULL,
  -- Full keystroke diagnostics
  keystroke_log    JSONB,            -- array of {char, timestamp, correct, finger, category}
  category_latency JSONB,            -- {letter, digit, punctuation, symbol, whitespace}: {avgMs, errorRate}
  finger_latency   JSONB,            -- per-finger stats: {fingerName: {avgMs, errorRate, mostMistyped}}
  -- AI coaching
  coach_summary    TEXT,             -- AI-generated verdict from /api/coach-summary
  -- Metadata
  language         TEXT DEFAULT 'en',
  topic            TEXT,             -- for topic mode
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS typing_sessions_user_id_idx ON typing_sessions(user_id);
CREATE INDEX IF NOT EXISTS typing_sessions_created_at_idx ON typing_sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS typing_sessions_mode_idx ON typing_sessions(mode);

ALTER TABLE typing_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only access own sessions"
  ON typing_sessions FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================
-- TABLE: custom_topics
-- Caches AI-generated topic passages per (user, topic)
-- ============================================================
CREATE TABLE IF NOT EXISTS custom_topics (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_text       TEXT NOT NULL,
  generated_corpus TEXT NOT NULL,
  source_summary   JSONB,           -- [{title, url, snippet}] from Tavily
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS custom_topics_user_topic_idx
  ON custom_topics(user_id, topic_text);

ALTER TABLE custom_topics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only access own topics"
  ON custom_topics FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================
-- TABLE: ghost_sessions
-- Stores compact replay data for personal-best sessions
-- ============================================================
CREATE TABLE IF NOT EXISTS ghost_sessions (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode         TEXT NOT NULL CHECK (mode IN ('code', 'academic', 'casual', 'syntax', 'custom', 'topic', 'interview', 'compose')),
  persona      TEXT NOT NULL DEFAULT 'coder' CHECK (persona IN ('coder', 'college', 'school')),
  wpm          NUMERIC(6,2) NOT NULL,
  -- Lean replay: [{c: "char", t: relativeTimestampMs}] — NOT the full keystroke_log
  replay_data  JSONB NOT NULL,
  -- The passage text that was used (needed to replay against same text)
  passage_hash TEXT NOT NULL,        -- SHA-256 of passage text for matching
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Only one ghost per user+mode+persona combo (their current personal best)
CREATE UNIQUE INDEX IF NOT EXISTS ghost_sessions_user_mode_persona_idx
  ON ghost_sessions(user_id, mode, persona);

CREATE INDEX IF NOT EXISTS ghost_sessions_user_id_idx ON ghost_sessions(user_id);

ALTER TABLE ghost_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only access own ghost sessions"
  ON ghost_sessions FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================
-- Helper function: auto-create profile on user signup
-- Trigger on auth.users insert
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name, persona)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', ''), 'coder')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger fires after each new auth user is created
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
