import { createAdminClient } from "@/lib/supabase/admin";

// ── Types ────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  display_name: string;
  persona: string;
  created_at: string;
  last_sign_in_at: string | null;
  session_count: number;
  avg_wpm: number | null;
  best_wpm: number | null;
}

export interface AdminSession {
  id: string;
  user_id: string;
  user_email: string;
  display_name: string;
  mode: string;
  persona: string;
  wpm: number;
  accuracy: number;
  duration_ms: number;
  char_count: number;
  coach_summary: string | null;
  topic: string | null;
  created_at: string;
}

export interface AdminStats {
  total_users: number;
  total_sessions: number;
  avg_wpm: number;
  new_users_today: number;
  new_users_week: number;
  sessions_today: number;
  sessions_week: number;
  most_popular_mode: string;
  avg_accuracy: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface ModeCount {
  mode: string;
  count: number;
  avg_wpm: number;
}

// ── Queries ──────────────────────────────────────────────────

export async function getAdminStats(): Promise<AdminStats> {
  const admin = createAdminClient();

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Count users via profiles table (avoids listUsers pagination type issues)
  const { count: totalUsers } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true });

  // Session aggregates
  const { data: sessionStats } = await admin
    .from("typing_sessions")
    .select("wpm, accuracy, mode, created_at");

  const sessions = sessionStats ?? [];
  const totalSessions = sessions.length;
  const avgWpm = sessions.length
    ? sessions.reduce((s, r) => s + Number(r.wpm), 0) / sessions.length
    : 0;
  const avgAccuracy = sessions.length
    ? sessions.reduce((s, r) => s + Number(r.accuracy), 0) / sessions.length
    : 0;

  const sessionsToday = sessions.filter((s) => s.created_at >= todayStart).length;
  const sessionsWeek = sessions.filter((s) => s.created_at >= weekStart).length;

  // Most popular mode
  const modeCounts: Record<string, number> = {};
  sessions.forEach((s) => {
    modeCounts[s.mode] = (modeCounts[s.mode] ?? 0) + 1;
  });
  const mostPopularMode =
    Object.entries(modeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

  // New users (from profiles table — created_at)
  const { data: profileStats } = await admin
    .from("profiles")
    .select("created_at");

  const profiles = profileStats ?? [];
  const newUsersToday = profiles.filter((p) => p.created_at >= todayStart).length;
  const newUsersWeek = profiles.filter((p) => p.created_at >= weekStart).length;

  return {
    total_users: totalUsers ?? 0,
    total_sessions: totalSessions,
    avg_wpm: Math.round(avgWpm * 10) / 10,
    avg_accuracy: Math.round(avgAccuracy * 10) / 10,
    new_users_today: newUsersToday,
    new_users_week: newUsersWeek,
    sessions_today: sessionsToday,
    sessions_week: sessionsWeek,
    most_popular_mode: mostPopularMode,
  };
}

export async function getSignupsByDay(days = 14): Promise<DailyCount[]> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data } = await admin
    .from("profiles")
    .select("created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: true });

  const counts: Record<string, number> = {};
  // Pre-fill all days with 0
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    counts[key] = 0;
  }
  (data ?? []).forEach((r) => {
    const key = r.created_at.slice(0, 10);
    if (key in counts) counts[key]++;
  });

  return Object.entries(counts).map(([date, count]) => ({ date, count }));
}

export async function getSessionsByDay(days = 14): Promise<DailyCount[]> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data } = await admin
    .from("typing_sessions")
    .select("created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: true });

  const counts: Record<string, number> = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    counts[d.toISOString().slice(0, 10)] = 0;
  }
  (data ?? []).forEach((r) => {
    const key = r.created_at.slice(0, 10);
    if (key in counts) counts[key]++;
  });

  return Object.entries(counts).map(([date, count]) => ({ date, count }));
}

export async function getModeBreakdown(): Promise<ModeCount[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("typing_sessions")
    .select("mode, wpm");

  const modeMap: Record<string, { count: number; totalWpm: number }> = {};
  (data ?? []).forEach((r) => {
    if (!modeMap[r.mode]) modeMap[r.mode] = { count: 0, totalWpm: 0 };
    modeMap[r.mode].count++;
    modeMap[r.mode].totalWpm += Number(r.wpm);
  });

  return Object.entries(modeMap)
    .map(([mode, { count, totalWpm }]) => ({
      mode,
      count,
      avg_wpm: Math.round((totalWpm / count) * 10) / 10,
    }))
    .sort((a, b) => b.count - a.count);
}

export async function getAllUsers(
  page = 1,
  perPage = 20,
  search = ""
): Promise<{ users: AdminUser[]; total: number }> {
  const admin = createAdminClient();

  // Get auth users
  const { data: authData } = await admin.auth.admin.listUsers({
    page,
    perPage: 1000, // get all to filter/join
  });
  const authUsers = authData?.users ?? [];

  // Get all profiles
  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, display_name, persona, created_at");

  // Get session stats per user
  const { data: sessionData } = await admin
    .from("typing_sessions")
    .select("user_id, wpm");

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.user_id, p])
  );

  // Build per-user session stats
  const sessionMap = new Map<string, { count: number; totalWpm: number; bestWpm: number }>();
  (sessionData ?? []).forEach((s) => {
    const existing = sessionMap.get(s.user_id) ?? { count: 0, totalWpm: 0, bestWpm: 0 };
    const wpm = Number(s.wpm);
    sessionMap.set(s.user_id, {
      count: existing.count + 1,
      totalWpm: existing.totalWpm + wpm,
      bestWpm: Math.max(existing.bestWpm, wpm),
    });
  });

  let merged: AdminUser[] = authUsers.map((u) => {
    const profile = profileMap.get(u.id);
    const stats = sessionMap.get(u.id);
    return {
      id: u.id,
      email: u.email ?? "",
      display_name: profile?.display_name ?? "",
      persona: profile?.persona ?? "coder",
      created_at: profile?.created_at ?? u.created_at,
      last_sign_in_at: u.last_sign_in_at ?? null,
      session_count: stats?.count ?? 0,
      avg_wpm: stats ? Math.round((stats.totalWpm / stats.count) * 10) / 10 : null,
      best_wpm: stats ? Math.round(stats.bestWpm * 10) / 10 : null,
    };
  });

  // Search filter
  if (search) {
    const q = search.toLowerCase();
    merged = merged.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.display_name.toLowerCase().includes(q)
    );
  }

  const total = merged.length;
  const paginated = merged.slice((page - 1) * perPage, page * perPage);

  return { users: paginated, total };
}

export async function getUserDetail(userId: string) {
  const admin = createAdminClient();

  const [userRes, profileRes, sessionsRes, ghostRes] = await Promise.all([
    admin.auth.admin.getUserById(userId),
    admin.from("profiles").select("*").eq("user_id", userId).single(),
    admin
      .from("typing_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("ghost_sessions")
      .select("id, mode, persona, wpm, created_at")
      .eq("user_id", userId),
  ]);

  return {
    user: userRes.data?.user ?? null,
    profile: profileRes.data,
    sessions: sessionsRes.data ?? [],
    ghosts: ghostRes.data ?? [],
  };
}

export async function getAllSessions(
  page = 1,
  perPage = 25,
  modeFilter = ""
): Promise<{ sessions: AdminSession[]; total: number }> {
  const admin = createAdminClient();

  let query = admin
    .from("typing_sessions")
    .select("id, user_id, mode, persona, wpm, accuracy, duration_ms, char_count, coach_summary, topic, created_at", { count: "exact" })
    .order("created_at", { ascending: false });

  if (modeFilter) query = query.eq("mode", modeFilter);

  const from = (page - 1) * perPage;
  query = query.range(from, from + perPage - 1);

  const { data, count } = await query;
  const sessions = data ?? [];

  // Get user emails for each unique user_id
  const userIds = [...new Set(sessions.map((s) => s.user_id))];
  const { data: authData } = userIds.length
    ? await admin.auth.admin.listUsers({ perPage: 1000 })
    : { data: { users: [] } };
  const emailMap = new Map(
    (authData?.users ?? []).map((u) => [u.id, u.email ?? ""])
  );

  const profileRows = userIds.length
    ? (await admin
        .from("profiles")
        .select("user_id, display_name")
        .in("user_id", userIds)).data
    : [];
  const profiles = profileRows ?? [];
  const nameMap = new Map((profiles ?? []).map((p) => [p.user_id, p.display_name]));

  const enriched: AdminSession[] = sessions.map((s) => ({
    ...s,
    wpm: Number(s.wpm),
    accuracy: Number(s.accuracy),
    user_email: emailMap.get(s.user_id) ?? s.user_id,
    display_name: nameMap.get(s.user_id) ?? "",
  }));

  return { sessions: enriched, total: count ?? 0 };
}
