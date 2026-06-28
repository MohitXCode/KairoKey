import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/profile/public?username=<display_name>
 * Returns a public, non-private summary of a user's typing profile.
 * No auth required — safe to call from shareable URLs.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username")?.trim();

  if (!username) {
    return NextResponse.json({ error: "username is required" }, { status: 400 });
  }

  const supabase = await createClient();

  // Fetch profile by display_name
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id, display_name, persona, current_streak, longest_streak, personal_bests")
    .ilike("display_name", username)
    .single();

  if (profileError || !profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  // Fetch last 30 sessions for chart + best WPM per mode
  const { data: sessions } = await supabase
    .from("typing_sessions")
    .select("wpm, accuracy, mode, created_at")
    .eq("user_id", profile.user_id)
    .order("created_at", { ascending: false })
    .limit(90);

  const sessionList = sessions ?? [];

  // WPM trend (last 30 sessions, chronological)
  const wpmTrend = sessionList
    .slice(0, 30)
    .reverse()
    .map((s) => ({ wpm: s.wpm, date: s.created_at }));

  // Best WPM per mode (top 5 modes by count)
  const modeMap: Record<string, number[]> = {};
  for (const s of sessionList) {
    if (!modeMap[s.mode]) modeMap[s.mode] = [];
    modeMap[s.mode].push(s.wpm);
  }
  const modeBests = Object.entries(modeMap)
    .map(([mode, wpms]) => ({
      mode,
      bestWpm: Math.max(...wpms),
      count: wpms.length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Overall stats
  const totalSessions = sessionList.length;
  const avgWpm = totalSessions > 0
    ? Math.round(sessionList.reduce((sum, s) => sum + s.wpm, 0) / totalSessions)
    : 0;
  const bestWpm = totalSessions > 0
    ? Math.max(...sessionList.map((s) => s.wpm))
    : 0;
  const avgAccuracy = totalSessions > 0
    ? Math.round(sessionList.reduce((sum, s) => sum + s.accuracy, 0) / totalSessions)
    : 0;

  return NextResponse.json({
    username: profile.display_name,
    persona: profile.persona,
    currentStreak: profile.current_streak,
    longestStreak: profile.longest_streak,
    totalSessions,
    avgWpm,
    bestWpm,
    avgAccuracy,
    wpmTrend,
    modeBests,
  });
}
