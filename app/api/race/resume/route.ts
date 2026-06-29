import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/race/resume
 * Host resumes a paused race.
 * Accumulates pause duration into pause_total_ms, clears paused_at, sets status → "active".
 * All clients receive the Realtime event and resume their timers.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { roomId } = body as { roomId?: string };
  if (!roomId) return NextResponse.json({ error: "roomId required" }, { status: 400 });

  const { data: room, error: roomErr } = await supabase
    .from("race_rooms")
    .select("id, status, host_id, paused_at, pause_total_ms")
    .eq("id", roomId)
    .single();

  if (roomErr || !room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.host_id !== user.id) return NextResponse.json({ error: "Only the host can resume" }, { status: 403 });
  if (room.status !== "paused") return NextResponse.json({ error: "Race is not paused" }, { status: 409 });

  // Calculate how long this pause lasted and accumulate it
  let additionalPauseMs = 0;
  if (room.paused_at) {
    additionalPauseMs = Date.now() - new Date(room.paused_at).getTime();
  }
  const newPauseTotalMs = (room.pause_total_ms ?? 0) + additionalPauseMs;

  const { error } = await supabase
    .from("race_rooms")
    .update({
      status:         "active",
      paused_at:      null,
      pause_total_ms: newPauseTotalMs,
    })
    .eq("id", roomId);

  if (error) return NextResponse.json({ error: "Failed to resume" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
