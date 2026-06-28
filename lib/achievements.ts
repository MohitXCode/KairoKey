// ============================================================
// KairoKey — Achievement / Badge System
// Computed client-side from session history + profile data
// All conditions use data already available on the dashboard
// ============================================================

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  description: string;
  /** Tier affects border/glow color */
  tier: "bronze" | "silver" | "gold" | "diamond";
  earned: boolean;
  /** Progress toward the milestone (0-100%) */
  progress: number;
}

interface SessionLike {
  wpm: number;
  accuracy: number;
  mode: string;
}

interface ProfileLike {
  current_streak?: number | null;
  longest_streak?: number | null;
  personal_bests?: Record<string, number> | null;
}

export function computeAchievements(
  sessions: SessionLike[],
  profile: ProfileLike | null
): Achievement[] {
  const maxWPM       = sessions.length ? Math.max(...sessions.map((s) => s.wpm)) : 0;
  const maxAccuracy  = sessions.length ? Math.max(...sessions.map((s) => s.accuracy)) : 0;
  const totalSessions = sessions.length;
  const codeSessions  = sessions.filter((s) => s.mode === "code").length;
  const quoteSessions = sessions.filter((s) => s.mode === "quote").length;
  const longestStreak = (profile?.longest_streak as number) ?? 0;
  const currentStreak = (profile?.current_streak as number) ?? 0;

  return [
    // ── Starter ─────────────────────────────────────────────
    {
      id: "first_key",
      icon: "🗝️",
      title: "First Key",
      description: "Complete your first session",
      tier: "bronze",
      earned: totalSessions >= 1,
      progress: Math.min(100, totalSessions * 100),
    },
    {
      id: "getting_started",
      icon: "🌱",
      title: "Getting Started",
      description: "Complete 10 sessions",
      tier: "bronze",
      earned: totalSessions >= 10,
      progress: Math.min(100, (totalSessions / 10) * 100),
    },

    // ── Speed ────────────────────────────────────────────────
    {
      id: "velocity",
      icon: "⚡",
      title: "Velocity",
      description: "Reach 60 WPM in any session",
      tier: "silver",
      earned: maxWPM >= 60,
      progress: Math.min(100, (maxWPM / 60) * 100),
    },
    {
      id: "swift_fingers",
      icon: "💨",
      title: "Swift Fingers",
      description: "Reach 80 WPM in any session",
      tier: "silver",
      earned: maxWPM >= 80,
      progress: Math.min(100, (maxWPM / 80) * 100),
    },
    {
      id: "speed_demon",
      icon: "🚀",
      title: "Speed Demon",
      description: "Reach 100 WPM in any session",
      tier: "gold",
      earned: maxWPM >= 100,
      progress: Math.min(100, (maxWPM / 100) * 100),
    },
    {
      id: "transcendence",
      icon: "🌟",
      title: "Transcendence",
      description: "Reach 120 WPM in any session",
      tier: "diamond",
      earned: maxWPM >= 120,
      progress: Math.min(100, (maxWPM / 120) * 100),
    },

    // ── Accuracy ─────────────────────────────────────────────
    {
      id: "sharpshooter",
      icon: "🎯",
      title: "Sharpshooter",
      description: "Complete a session with 95%+ accuracy",
      tier: "silver",
      earned: maxAccuracy >= 95,
      progress: Math.min(100, (maxAccuracy / 95) * 100),
    },
    {
      id: "sniper",
      icon: "🏹",
      title: "Sniper",
      description: "Complete a session with 99%+ accuracy",
      tier: "gold",
      earned: maxAccuracy >= 99,
      progress: Math.min(100, (maxAccuracy / 99) * 100),
    },

    // ── Streaks ──────────────────────────────────────────────
    {
      id: "on_fire",
      icon: "🔥",
      title: "On Fire",
      description: "Maintain a 3-day streak",
      tier: "silver",
      earned: longestStreak >= 3,
      progress: Math.min(100, (longestStreak / 3) * 100),
    },
    {
      id: "diamond_fingers",
      icon: "💎",
      title: "Diamond Fingers",
      description: "Maintain a 7-day streak",
      tier: "gold",
      earned: longestStreak >= 7,
      progress: Math.min(100, (longestStreak / 7) * 100),
    },
    {
      id: "unstoppable",
      icon: "🏆",
      title: "Unstoppable",
      description: "Maintain a 30-day streak",
      tier: "diamond",
      earned: longestStreak >= 30,
      progress: Math.min(100, (longestStreak / 30) * 100),
    },

    // ── Mode-specific ────────────────────────────────────────
    {
      id: "tenx_dev",
      icon: "👨‍💻",
      title: "10x Dev",
      description: "Complete 50 code mode sessions",
      tier: "gold",
      earned: codeSessions >= 50,
      progress: Math.min(100, (codeSessions / 50) * 100),
    },
    {
      id: "philosopher",
      icon: "📜",
      title: "Philosopher",
      description: "Type 20 quotes",
      tier: "bronze",
      earned: quoteSessions >= 20,
      progress: Math.min(100, (quoteSessions / 20) * 100),
    },
    {
      id: "scholar",
      icon: "📚",
      title: "Scholar",
      description: "Complete 50 total sessions",
      tier: "silver",
      earned: totalSessions >= 50,
      progress: Math.min(100, (totalSessions / 50) * 100),
    },
    {
      id: "dedicated",
      icon: "🎖️",
      title: "Dedicated",
      description: "Complete 100 total sessions",
      tier: "gold",
      earned: totalSessions >= 100,
      progress: Math.min(100, (totalSessions / 100) * 100),
    },
  ];
}

export const TIER_STYLES: Record<Achievement["tier"], string> = {
  bronze:  "border-amber-700/60 bg-amber-950/20 text-amber-600",
  silver:  "border-slate-400/60 bg-slate-900/20 text-slate-300",
  gold:    "border-yellow-500/60 bg-yellow-950/20 text-yellow-400",
  diamond: "border-cyan-400/60 bg-cyan-950/20 text-cyan-300",
};
