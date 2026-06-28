-- Migration 008: KairoKey Proctored Final Exam
-- Run in Supabase SQL editor AFTER 007_sub_chapters.sql

-- ── 1. exam_attempts table ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS exam_attempts (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_number  INT         NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
  status          TEXT        NOT NULL DEFAULT 'in_progress'
                              CHECK (status IN ('in_progress','passed','failed','forfeited')),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ,
  -- Per-module results: [{ index, title, wpm, accuracy, passed, duration_ms, passages_completed }]
  modules         JSONB       NOT NULL DEFAULT '[]',
  warnings        INT         NOT NULL DEFAULT 0,
  -- Violation log: [{ type, timestamp, module_index }]
  violation_log   JSONB       NOT NULL DEFAULT '[]',
  final_wpm       INT,
  final_accuracy  INT,
  certificate_id  UUID        UNIQUE,    -- set only when status = 'passed'
  UNIQUE(user_id, attempt_number)
);

ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own exam attempts"
  ON exam_attempts FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Public read for certificate verification (no auth required)
CREATE POLICY "Public certificate verification"
  ON exam_attempts FOR SELECT
  USING (certificate_id IS NOT NULL);

-- ── 2. Fast lookups ──────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_exam_attempts_user   ON exam_attempts (user_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_certid ON exam_attempts (certificate_id) WHERE certificate_id IS NOT NULL;

-- ── 3. Add 'exam' to typing_sessions mode constraint ─────────────────────────
ALTER TABLE typing_sessions
  DROP CONSTRAINT IF EXISTS typing_sessions_mode_check;

ALTER TABLE typing_sessions
  ADD CONSTRAINT typing_sessions_mode_check
  CHECK (mode IN (
    'code','academic','casual','syntax','custom',
    'topic','interview','compose','quote','lesson','exam'
  ));

-- ── 4. Comments ──────────────────────────────────────────────────────────────
COMMENT ON TABLE exam_attempts IS
  'Proctored final exam attempts. Max 3 per user. Passing all 4 modules issues a certificate.';

COMMENT ON COLUMN exam_attempts.modules IS
  'Array of per-module results: [{ index:0-3, wpm, accuracy, passed, duration_ms }]';

COMMENT ON COLUMN exam_attempts.violation_log IS
  'Array of proctoring violations: [{ type:"tab_switch"|"fullscreen_exit"|"paste"|"devtools", timestamp, module_index }]';
