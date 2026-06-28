import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { expandKeystrokeLog } from "@/lib/typing/keystroke-codec";
import type { MinKeystroke } from "@/lib/typing/keystroke-codec";

export interface KeyStats {
  char:     string;
  hits:     number;
  misses:   number;
  avgLatMs: number;
  errorRate: number;
}

/**
 * GET /api/key-heatmap
 * Reads the last 10 sessions' keystroke_log for the current user,
 * decodes them, and returns per-character aggregated stats.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Fetch last 10 sessions with keystroke_log (heavy column, limited count)
  const { data, error } = await supabase
    .from("typing_sessions")
    .select("keystroke_log")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
  }

  // Aggregate per-character stats
  const statsMap: Record<string, { hits: number; misses: number; totalLatMs: number }> = {};

  for (const session of data ?? []) {
    const raw = session.keystroke_log as MinKeystroke[] | null;
    if (!raw || !Array.isArray(raw)) continue;

    const log = expandKeystrokeLog(raw);
    for (const k of log) {
      const char = k.char.toLowerCase();
      // Only track printable single chars (skip newline, tab, spaces for heatmap)
      if (char.length !== 1 || char === " " || char === "\n" || char === "\t") continue;

      if (!statsMap[char]) statsMap[char] = { hits: 0, misses: 0, totalLatMs: 0 };
      if (k.correct) {
        statsMap[char].hits++;
      } else {
        statsMap[char].misses++;
      }
      statsMap[char].totalLatMs += k.latencyMs;
    }
  }

  // Convert to array
  const stats: KeyStats[] = Object.entries(statsMap).map(([char, s]) => {
    const total = s.hits + s.misses;
    return {
      char,
      hits:      s.hits,
      misses:    s.misses,
      avgLatMs:  total > 0 ? Math.round(s.totalLatMs / total) : 0,
      errorRate: total > 0 ? s.misses / total : 0,
    };
  });

  return NextResponse.json({ stats });
}
