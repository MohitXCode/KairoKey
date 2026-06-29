import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { FingerCode } from "@/lib/typing/finger-map";

/**
 * GET /api/finger-heatmap
 *
 * Returns per-finger latency aggregated across the last N sessions
 * that have finger_latency data. Also returns an early-vs-recent
 * comparison for progressive growth display on the dashboard.
 *
 * Response shape:
 * {
 *   current: Record<FingerCode, { avgMs, errorRate, count, errorCount, mistypes }>
 *   early:   Record<FingerCode, { avgMs, errorRate, count }>   // oldest third
 *   recent:  Record<FingerCode, { avgMs, errorRate, count }>   // newest third
 *   sessionCount: number
 * }
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Fetch last 30 sessions that have finger_latency stored
  const { data, error } = await supabase
    .from("typing_sessions")
    .select("finger_latency, created_at")
    .eq("user_id", user.id)
    .not("finger_latency", "is", null)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
  }

  const sessions = (data ?? []).filter((s) => s.finger_latency != null);

  if (sessions.length === 0) {
    return NextResponse.json({
      current: {},
      early: {},
      recent: {},
      sessionCount: 0,
    });
  }

  // ── Helper: aggregate a slice of sessions ──────────────────────
  type FingerAgg = {
    totalLatMs: number;
    totalCount: number;
    errorCount: number;
    mistypes: Record<string, number>;
  };

  function aggregateSessions(slice: typeof sessions): Record<string, {
    avgMs: number;
    errorRate: number;
    count: number;
    errorCount: number;
    mistypes: Record<string, number>;
  }> {
    const agg: Record<string, FingerAgg> = {};

    for (const session of slice) {
      const fl = session.finger_latency as Record<string, {
        avgMs?: number;
        errorRate?: number;
        count?: number;
        totalLatencyMs?: number;
        errorCount?: number;
        mistypes?: Record<string, number>;
      }>;

      if (!fl || typeof fl !== "object") continue;

      for (const [finger, stats] of Object.entries(fl)) {
        if (!stats || typeof stats !== "object") continue;

        const count = stats.count ?? 0;
        if (count === 0) continue;

        if (!agg[finger]) {
          agg[finger] = { totalLatMs: 0, totalCount: 0, errorCount: 0, mistypes: {} };
        }

        // totalLatencyMs is persisted; fall back to avgMs * count
        const totalLat = stats.totalLatencyMs ?? ((stats.avgMs ?? 0) * count);
        agg[finger].totalLatMs += totalLat;
        agg[finger].totalCount += count;
        agg[finger].errorCount += stats.errorCount ?? 0;

        // Merge mistypes
        for (const [char, cnt] of Object.entries(stats.mistypes ?? {})) {
          agg[finger].mistypes[char] = (agg[finger].mistypes[char] ?? 0) + (cnt as number);
        }
      }
    }

    // Convert to output shape
    const result: Record<string, {
      avgMs: number; errorRate: number; count: number; errorCount: number; mistypes: Record<string, number>;
    }> = {};

    for (const [finger, a] of Object.entries(agg)) {
      if (a.totalCount === 0) continue;
      result[finger] = {
        avgMs:     Math.round(a.totalLatMs / a.totalCount),
        errorRate: a.errorCount / a.totalCount,
        count:     a.totalCount,
        errorCount: a.errorCount,
        mistypes:  a.mistypes,
      };
    }

    return result;
  }

  // ── Current = all sessions aggregated ──────────────────────────
  const current = aggregateSessions(sessions);

  // ── Progressive split: early = oldest third, recent = newest third ──
  // sessions is sorted newest→oldest, so reverse for chronological
  const chronological = [...sessions].reverse();
  const third = Math.max(1, Math.floor(chronological.length / 3));
  const earlySlice  = chronological.slice(0, third);
  const recentSlice = chronological.slice(-third);

  const early  = aggregateSessions(earlySlice);
  const recent = aggregateSessions(recentSlice);

  return NextResponse.json({
    current,
    early,
    recent,
    sessionCount: sessions.length,
  });
}
