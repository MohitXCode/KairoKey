import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/admin/export-users
 * Downloads all user data as CSV — admin-only.
 */
export async function GET() {
  // Auth check — must be signed in as admin
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map(e => e.trim());

  if (!user || !adminEmails.includes(user.email ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();

  // Fetch profiles + session stats
  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, display_name, persona, current_streak, longest_streak, created_at")
    .order("created_at", { ascending: false });

  const { data: sessionData } = await admin
    .from("typing_sessions")
    .select("user_id, wpm, accuracy");

  // Build session stats map
  const sessionMap: Record<string, { count: number; totalWpm: number; bestWpm: number; totalAcc: number }> = {};
  for (const s of sessionData ?? []) {
    if (!sessionMap[s.user_id]) {
      sessionMap[s.user_id] = { count: 0, totalWpm: 0, bestWpm: 0, totalAcc: 0 };
    }
    const entry = sessionMap[s.user_id];
    entry.count++;
    entry.totalWpm += Number(s.wpm);
    entry.totalAcc += Number(s.accuracy);
    entry.bestWpm = Math.max(entry.bestWpm, Number(s.wpm));
  }

  // Build CSV
  const headers = [
    "user_id", "display_name", "persona",
    "current_streak", "longest_streak",
    "total_sessions", "avg_wpm", "best_wpm", "avg_accuracy",
    "created_at"
  ];

  const rows = (profiles ?? []).map(p => {
    const stats = sessionMap[p.user_id];
    const avgWpm  = stats ? Math.round(stats.totalWpm / stats.count) : 0;
    const bestWpm = stats ? Math.round(stats.bestWpm) : 0;
    const avgAcc  = stats ? Math.round(stats.totalAcc / stats.count) : 0;
    return [
      p.user_id,
      `"${(p.display_name ?? "").replace(/"/g, '""')}"`,
      p.persona,
      p.current_streak,
      p.longest_streak,
      stats?.count ?? 0,
      avgWpm,
      bestWpm,
      avgAcc,
      p.created_at,
    ].join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");
  const filename = `kairokey-users-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
