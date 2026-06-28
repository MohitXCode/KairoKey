-- ============================================================
-- KairoKey — Migration v5: Real-time Multiplayer Race
-- Run in Supabase SQL Editor after 004_lessons_certificate.sql
-- ============================================================

-- ── 1. Race rooms ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS race_rooms (
  id            text PRIMARY KEY DEFAULT substr(md5(random()::text), 1, 8),
  passage       text NOT NULL,
  status        text NOT NULL DEFAULT 'waiting'
                  CHECK (status IN ('waiting', 'countdown', 'active', 'finished')),
  host_id       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  max_players   smallint NOT NULL DEFAULT 4,
  created_at    timestamptz NOT NULL DEFAULT now(),
  started_at    timestamptz
);

-- Auto-expire open rooms after 30 minutes (soft delete via status)
CREATE INDEX IF NOT EXISTS idx_race_rooms_status ON race_rooms(status, created_at);

-- ── 2. Race participants (one row per player per room) ─────────
CREATE TABLE IF NOT EXISTS race_participants (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         text NOT NULL REFERENCES race_rooms(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name    text NOT NULL DEFAULT 'Anonymous',
  progress        smallint NOT NULL DEFAULT 0,  -- correct chars typed
  wpm             numeric(6,2) NOT NULL DEFAULT 0,
  accuracy        numeric(5,2) NOT NULL DEFAULT 100,
  finished        boolean NOT NULL DEFAULT false,
  finish_position smallint,
  joined_at       timestamptz NOT NULL DEFAULT now(),
  finished_at     timestamptz,
  UNIQUE (room_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_race_participants_room ON race_participants(room_id);

-- ── 3. RLS ────────────────────────────────────────────────────
ALTER TABLE race_rooms        ENABLE ROW LEVEL SECURITY;
ALTER TABLE race_participants ENABLE ROW LEVEL SECURITY;

-- race_rooms: anyone can read; authenticated users can create
CREATE POLICY "race_rooms_select" ON race_rooms FOR SELECT USING (true);
CREATE POLICY "race_rooms_insert" ON race_rooms FOR INSERT TO authenticated WITH CHECK (host_id = auth.uid());
CREATE POLICY "race_rooms_update" ON race_rooms FOR UPDATE TO authenticated USING (host_id = auth.uid());

-- race_participants: anyone can read; users can manage their own row
CREATE POLICY "race_participants_select" ON race_participants FOR SELECT USING (true);
CREATE POLICY "race_participants_insert" ON race_participants FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "race_participants_update" ON race_participants FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "race_participants_delete" ON race_participants FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- ── 4. Enable Realtime on both tables ─────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE race_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE race_participants;

-- ── 5. Helper: clean up stale waiting rooms (> 1 hour old) ───
CREATE OR REPLACE FUNCTION cleanup_stale_race_rooms()
RETURNS void LANGUAGE sql SECURITY DEFINER AS $$
  UPDATE race_rooms
  SET    status = 'finished'
  WHERE  status IN ('waiting', 'countdown', 'active')
    AND  created_at < now() - interval '1 hour';
$$;
