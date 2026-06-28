import { NextRequest, NextResponse } from "next/server";
import { authenticateApiKey } from "@/lib/api-keys";
import { createAdminClient } from "@/lib/supabase/admin";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type" };

export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }

/** GET /api/v1/me/stats — aggregated stats by mode + monthly bests */
export async function GET(req: NextRequest) {
  const userId = await authenticateApiKey(req.headers.get("Authorization"));
  if (!userId) return NextResponse.json({ error: "Invalid API key" }, { status: 401, headers: CORS });

  const admin = createAdminClient();
  const { data: sessions } = await admin
    .from("typing_sessions")
    .select("wpm, accuracy, mode, duration_ms, char_count, created_at")
    .eq("user_id", userId);

  const all = sessions ?? [];

  // By mode breakdown
  const byMode: Record<string, { count: number; bestWpm: number; avgWpm: number; avgAccuracy: number }> = {};
  for (const s of all) {
    const mode = s.mode ?? "unknown";
    if (!byMode[mode]) byMode[mode] = { count: 0, bestWpm: 0, avgWpm: 0, avgAccuracy: 0 };
    byMode[mode].count++;
    if ((s.wpm ?? 0) > byMode[mode].bestWpm) byMode[mode].bestWpm = s.wpm ?? 0;
  }
  for (const mode of Object.keys(byMode)) {
    const modeSessions = all.filter((s) => (s.mode ?? "unknown") === mode);
    byMode[mode].avgWpm = Math.round(modeSessions.reduce((a, s) => a + (s.wpm ?? 0), 0) / modeSessions.length);
    byMode[mode].avgAccuracy = Math.round(modeSessions.reduce((a, s) => a + (s.accuracy ?? 0), 0) / modeSessions.length * 10) / 10;
  }

  return NextResponse.json({
    overall: {
      totalSessions: all.length,
      bestWpm: all.length > 0 ? Math.max(...all.map((s) => s.wpm ?? 0)) : 0,
      avgWpm: all.length > 0 ? Math.round(all.reduce((a, s) => a + (s.wpm ?? 0), 0) / all.length) : 0,
      avgAccuracy: all.length > 0 ? Math.round(all.reduce((a, s) => a + (s.accuracy ?? 0), 0) / all.length * 10) / 10 : 0,
      totalTimeHours: Math.round(all.reduce((a, s) => a + (s.duration_ms ?? 0), 0) / 3600000 * 10) / 10,
    },
    byMode,
  }, { headers: CORS });
}