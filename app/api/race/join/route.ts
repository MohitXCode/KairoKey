import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/race/join
 * Body: { roomId: string }
 * Joins an existing waiting room.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { roomId?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { roomId } = body;
  if (!roomId) return NextResponse.json({ error: "roomId required" }, { status: 400 });

  // Check room exists and is open
  const { data: room } = await supabase
    .from("race_rooms")
    .select("id, status, max_players")
    .eq("id", roomId)
    .single();

  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (room.status !== "waiting") return NextResponse.json({ error: "Race already started" }, { status: 409 });

  // Check room isn't full
  const { count } = await supabase
    .from("race_participants")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId);

  if ((count ?? 0) >= room.max_players) {
    return NextResponse.json({ error: "Room is full" }, { status: 409 });
  }

  // Get display name
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .single();

  const displayName = profile?.display_name || user.email?.split("@")[0] || "Racer";

  // Upsert to handle re-join gracefully
  const { error } = await supabase
    .from("race_participants")
    .upsert({ room_id: roomId, user_id: user.id, display_name: displayName }, { onConflict: "room_id,user_id" });

  if (error) return NextResponse.json({ error: "Failed to join" }, { status: 500 });

  return NextResponse.json({ ok: true, roomId });
}
