-- ============================================================
-- KairoKey — Rollback: Drop theme column from profiles
-- Run in Supabase SQL Editor ONLY if you previously ran
-- 007_theme_column.sql and want to remove it.
-- ============================================================

-- 1. Drop the check constraint first
ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_theme_check;

-- 2. Drop the theme column
ALTER TABLE profiles
  DROP COLUMN IF EXISTS theme;
