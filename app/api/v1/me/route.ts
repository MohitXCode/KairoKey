import { NextRequest, NextResponse } from "next/server";
import { authenticateApiKey } from "@/lib/api-keys";
import { createAdminClient } from "@/lib/supabase/admin";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/** GET /api/v1/me — profile + all-time stats */
export async function GET(req: NextRequest) {
  const userId = await authenticateApiKey(req.headers.get("Authorization"));
  if (!userId) {
    return NextResponse.json({ error: "Invalid or missing API key. Pass: Authorization: Bearer kk_live_..." }, { status: 401, headers: CORS });
  }

  const admin = createAdminClient();

  const [profileRes, statsRes] = await Promise.all([
    admin.from("profiles").select("display_name, persona, created_at").eq("user_id", userId).single(),
    admin.from("typing_sessions").select("wpm, accuracy, duration_ms, char_count, mode, created_at").eq("user_id", userId),
  ]);

  const profile = profileRes.data;
  const sessions = statsRes.data ?? [];

  const totalSessions = sessions.length;
  const bestWpm = totalSessions > 0 ? Math.max(...sessions.map((s) => s.wpm ?? 0)) : 0;
  const avgWpm = totalSessions > 0 ? Math.round(sessions.reduce((a, s) => a + (s.wpm ?? 0), 0) / totalSessions) : 0;
  const avgAccuracy = totalSessions > 0 ? Math.round(sessions.reduce((a, s) => a + (s.accuracy ?? 0), 0) / totalSessions * 10) / 10 : 0;
  const totalTimeHours = Math.round(sessions.reduce((a, s) => a + (s.duration_ms ?? 0), 0) / 3600000 * 10) / 10;

  return NextResponse.json({
    displayName: profile?.display_name ?? null,
    persona: profile?.persona ?? null,
    memberSince: profile?.created_at ?? null,
    stats: {
      totalSessions,
      bestWpm,
      avgWpm,
      avgAccuracy,
      totalTimeHours,
    },
  }, { headers: CORS });
}