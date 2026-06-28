import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  roomId:   z.string().min(1),
  progress: z.number().min(0).max(5000),
  wpm:      z.number().min(0).max(500),
  accuracy: z.number().min(0).max(100),
  finished: z.boolean().optional(),
});

/**
 * POST /api/race/progress
 * Updates the calling user's progress in the given race room.
 * Called every 5 correct chars typed (not every keystroke).
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  const { roomId, progress, wpm, accuracy, finished } = parsed.data;

  // Get current position count if finishing
  let finish_position: number | undefined;
  if (finished) {
    const { count } = await supabase
      .from("race_participants")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .eq("finished", true);
    finish_position = (count ?? 0) + 1;
  }

  const update: Record<string, unknown> = { progress, wpm, accuracy };
  if (finished) {
    update.finished        = true;
    update.finish_position = finish_position;
    update.finished_at     = new Date().toISOString();
  }

  const { error } = await supabase
    .from("race_participants")
    .update(update)
    .eq("room_id", roomId)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: "Update failed" }, { status: 500 });

  // If all participants finished, mark room as finished
  if (finished) {
    const { data: room } = await supabase
      .from("race_rooms")
      .select("max_players")
      .eq("id", roomId)
      .single();

    const { count: totalFinished } = await supabase
      .from("race_participants")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .eq("finished", true);

    if (room && (totalFinished ?? 0) >= (room.max_players ?? 4)) {
      await supabase.from("race_rooms").update({ status: "finished" }).eq("id", roomId);
    }
  }

  return NextResponse.json({ ok: true });
}
