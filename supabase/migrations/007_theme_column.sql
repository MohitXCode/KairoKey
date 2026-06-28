-- ============================================================
-- KairoKey — Migration v7: Add theme column to profiles
-- Run in Supabase SQL Editor after 006_office_persona.sql
-- ============================================================

-- ── 1. Add theme column ────────────────────────────────────────
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'default-dark';

-- ── 2. Constrain to allowed themes ────────────────────────────
ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_theme_check;

ALTER TABLE profiles
  ADD CONSTRAINT profiles_theme_check
  CHECK (theme IN (
    'default-dark',
    'default-light',
    'dracula',
    'nord',
    'tokyo-night',
    'monokai'
  ));
