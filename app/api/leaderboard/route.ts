import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/leaderboard?mode=code&period=all
 *
 * Returns top 50 typists via the get_leaderboard() SECURITY DEFINER
 * function — bypasses RLS so all users are visible.
 *
 * Query params:
 *   mode   — optional, one of: code | topic | interview | casual | quote | all
 *   period — reserved for future (weekly/all-time), currently ignored
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");
  const modeFilter = !mode || mode === "all" ? null : mode;

  const supabase = await createClient();

  // Call the SECURITY DEFINER Postgres function
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc("get_leaderboard", {
    p_mode: modeFilter,
  });

  if (error) {
    console.error("[leaderboard]", error);
    return NextResponse.json({ error: "Failed to fetch leaderboard" }, { status: 500 });
  }

  return NextResponse.json({ leaderboard: data ?? [] });
}
