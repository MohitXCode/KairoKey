import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/race/pause
 * Host pauses an active race. Records paused_at timestamp.
 * All clients receive the Realtime status → "paused" event and freeze the timer.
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
    .select("id, status, host_id")
    .eq("id", roomId)
    .single();

  if (roomErr || !room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.host_id !== user.id) return NextResponse.json({ error: "Only the host can pause" }, { status: 403 });
  if (room.status !== "active") return NextResponse.json({ error: "Race is not active" }, { status: 409 });

  const { error } = await supabase
    .from("race_rooms")
    .update({ status: "paused", paused_at: new Date().toISOString() })
    .eq("id", roomId);

  if (error) return NextResponse.json({ error: "Failed to pause" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
