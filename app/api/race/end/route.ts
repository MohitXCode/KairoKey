import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/race/end
 * Marks a race room as finished. Accepts two scenarios:
 *  1. Timer expiry — any participant can call when timer runs out (validates elapsed time)
 *  2. Host force-end — host can end the race at any time (body: { force: true })
 *  3. Pause auto-end — any participant calls when pause exceeded 10 minutes
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { roomId, force } = body as { roomId?: string; force?: boolean };
  if (!roomId) return NextResponse.json({ error: "roomId required" }, { status: 400 });

  const { data: room, error: roomErr } = await supabase
    .from("race_rooms")
    .select("id, status, host_id, timer_seconds, started_at, pause_total_ms, paused_at")
    .eq("id", roomId)
    .single();

  if (roomErr || !room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  // Already finished — idempotent
  if (room.status === "finished") return NextResponse.json({ ok: true });

  // Only host can force-end
  if (force) {
    if (room.host_id !== user.id) {
      return NextResponse.json({ error: "Only the host can force-end the race" }, { status: 403 });
    }
  } else if (room.status === "paused") {
    // Auto-end from pause timeout — verify pause actually exceeded 10 min
    const pausedSince = room.paused_at ? Date.now() - new Date(room.paused_at).getTime() : 0;
    if (pausedSince < 10 * 60 * 1000 - 2000) {
      return NextResponse.json({ error: "Pause has not exceeded 10 minutes yet" }, { status: 409 });
    }
  } else if (room.status === "active") {
    // Timer expiry — verify time has elapsed (for timed races)
    if (room.timer_seconds && room.started_at) {
      const pauseMs  = room.pause_total_ms ?? 0;
      const elapsed  = (Date.now() - new Date(room.started_at).getTime() - pauseMs) / 1000;
      if (elapsed < room.timer_seconds - 2) {
        return NextResponse.json({ error: "Timer has not expired yet" }, { status: 409 });
      }
    }
  } else {
    return NextResponse.json({ error: "Race cannot be ended from this state" }, { status: 409 });
  }

  const { error: updateErr } = await supabase
    .from("race_rooms")
    .update({ status: "finished", paused_at: null })
    .eq("id", roomId);

  if (updateErr) return NextResponse.json({ error: "Failed to finish race" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
