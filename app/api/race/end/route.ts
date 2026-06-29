import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/race/end
 * Marks a race room as finished when the timer expires (timed mode).
 * Any participant can trigger this — the server validates the room is active.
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

  // Verify the room exists and is still active
  const { data: room, error: roomErr } = await supabase
    .from("race_rooms")
    .select("id, status, timer_seconds, started_at")
    .eq("id", roomId)
    .single();

  if (roomErr || !room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  if (room.status === "finished") {
    // Already finished — idempotent, return OK
    return NextResponse.json({ ok: true });
  }

  if (room.status !== "active") {
    return NextResponse.json({ error: "Race is not active" }, { status: 409 });
  }

  // For timed races: verify the timer has actually elapsed before accepting
  if (room.timer_seconds && room.started_at) {
    const elapsed = (Date.now() - new Date(room.started_at).getTime()) / 1000;
    if (elapsed < room.timer_seconds - 2) {
      // Give 2-second grace to handle minor clock skew between clients and server
      return NextResponse.json({ error: "Timer has not expired yet" }, { status: 409 });
    }
  }

  const { error: updateErr } = await supabase
    .from("race_rooms")
    .update({ status: "finished" })
    .eq("id", roomId);

  if (updateErr) {
    return NextResponse.json({ error: "Failed to finish race" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
