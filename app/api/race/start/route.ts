import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/race/start
 * Called by the host to start a race.
 * Runs server-side so Supabase RLS doesn't block the room status update.
 *
 * Flow:
 *  1. Verify caller is authenticated + is the room host
 *  2. Set status → "countdown"  (Realtime fires on all clients → they show 3-2-1)
 *  3. Wait 4 s on the server
 *  4. Set status → "active" + started_at  (Realtime fires → all clients begin typing)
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

  // Verify the caller is the host of this room
  const { data: room, error: roomErr } = await supabase
    .from("race_rooms")
    .select("id, status, host_id")
    .eq("id", roomId)
    .single();

  if (roomErr || !room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  if (room.host_id !== user.id) {
    return NextResponse.json({ error: "Only the host can start the race" }, { status: 403 });
  }

  if (room.status !== "waiting") {
    return NextResponse.json({ error: "Race already started" }, { status: 409 });
  }

  // ── Phase 1: Set countdown — Realtime notifies all clients ──
  const { error: countdownErr } = await supabase
    .from("race_rooms")
    .update({ status: "countdown" })
    .eq("id", roomId);

  if (countdownErr) {
    console.error("[race/start] countdown update error:", countdownErr.message);
    return NextResponse.json({ error: "Failed to start countdown" }, { status: 500 });
  }

  // ── Wait 4 s (3-2-1-GO display on clients) ─────────────────
  await new Promise((r) => setTimeout(r, 4000));

  // ── Phase 2: Set active — Realtime fires typing begin ───────
  const { error: activeErr } = await supabase
    .from("race_rooms")
    .update({ status: "active", started_at: new Date().toISOString() })
    .eq("id", roomId);

  if (activeErr) {
    console.error("[race/start] active update error:", activeErr.message);
    return NextResponse.json({ error: "Failed to activate race" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
