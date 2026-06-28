import type { Metadata } from "next";
import {
  getAdminStats,
  getSignupsByDay,
  getSessionsByDay,
  getModeBreakdown,
} from "@/lib/admin/queries";
import { Users, Activity, Zap, TrendingUp, Target, Clock } from "lucide-react";

export const metadata: Metadata = { title: "Admin Dashboard | KairoKey" };
export const dynamic = "force-dynamic";

// ── Stat Card ──────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-5 flex flex-col gap-3 bg-background ${
        accent ? "border-primary/20" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-muted-foreground tracking-widest uppercase">
          {label}
        </span>
        <Icon size={14} className="text-muted-foreground/50" />
      </div>
      <div className="text-3xl font-display text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

// ── Bar Chart (CSS) ────────────────────────────────────────────

function BarChart({
  data,
  label,
}: {
  data: { date: string; count: number }[];
  label: string;
}) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="flex flex-col gap-3">
      <span className="text-xs font-mono text-muted-foreground tracking-widest uppercase">
        {label}
      </span>
      <div className="flex items-end gap-1 h-20">
        {data.map((d) => {
          const pct = Math.max((d.count / max) * 100, d.count > 0 ? 8 : 2);
          return (
            <div
              key={d.date}
              className="flex-1 flex flex-col items-center gap-1 group"
            >
              <div
                className="w-full rounded-sm bg-muted group-hover:bg-primary/30 transition-colors"
                style={{ height: `${pct}%` }}
                title={`${d.date}: ${d.count}`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] font-mono text-muted-foreground/60">
        <span>{data[0]?.date.slice(5)}</span>
        <span>{data[data.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}

// ── Mode Breakdown ─────────────────────────────────────────────

function ModeBar({
  data,
  total,
}: {
  data: { mode: string; count: number; avg_wpm: number }[];
  total: number;
}) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-xs font-mono text-muted-foreground tracking-widest uppercase">
        Mode Distribution
      </span>
      {data.slice(0, 8).map((m) => {
        const pct   = total > 0 ? ((m.count / total) * 100).toFixed(1) : "0";
        const width = total > 0 ? (m.count / total) * 100 : 0;
        return (
          <div key={m.mode} className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-foreground capitalize">
                {m.mode}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-muted-foreground">
                  {m.avg_wpm} wpm avg
                </span>
                <span className="text-xs font-mono text-muted-foreground/60 w-12 text-right">
                  {pct}%
                </span>
              </div>
            </div>
            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary/50 rounded-full transition-all"
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────

export default async function AdminDashboardPage() {
  const [stats, signups, sessions, modes] = await Promise.all([
    getAdminStats(),
    getSignupsByDay(14),
    getSessionsByDay(14),
    getModeBreakdown(),
  ]);

  const totalModeSessions = modes.reduce((s, m) => s + m.count, 0);

  return (
    <div className="p-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-display text-foreground mb-1">Dashboard</h1>
        <p className="text-sm text-muted-foreground font-mono">
          Platform overview · real-time data
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard
          label="Total Users"
          value={stats.total_users.toLocaleString()}
          sub={`+${stats.new_users_week} this week`}
          icon={Users}
          accent
        />
        <StatCard
          label="Total Sessions"
          value={stats.total_sessions.toLocaleString()}
          sub={`${stats.sessions_today} today`}
          icon={Activity}
        />
        <StatCard
          label="Avg WPM"
          value={stats.avg_wpm || "—"}
          sub="across all sessions"
          icon={Zap}
        />
        <StatCard
          label="Avg Accuracy"
          value={stats.avg_accuracy ? `${stats.avg_accuracy}%` : "—"}
          sub="across all sessions"
          icon={Target}
        />
        <StatCard
          label="New Users Today"
          value={stats.new_users_today}
          sub={`${stats.new_users_week} this week`}
          icon={TrendingUp}
        />
        <StatCard
          label="Top Mode"
          value={stats.most_popular_mode}
          sub="most sessions"
          icon={Clock}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        <div className="border border-border bg-background rounded-xl p-5">
          <BarChart data={signups} label="Signups — last 14 days" />
        </div>
        <div className="border border-border bg-background rounded-xl p-5">
          <BarChart data={sessions} label="Sessions — last 14 days" />
        </div>
      </div>

      {/* Mode Breakdown */}
      <div className="border border-border bg-background rounded-xl p-5 mb-8">
        <ModeBar data={modes} total={totalModeSessions} />
      </div>

      {/* Quick links */}
      <div className="flex items-center gap-4">
        <a
          href="/admin/users"
          className="text-xs font-mono text-muted-foreground hover:text-foreground underline transition-colors"
        >
          → Manage users
        </a>
        <a
          href="/admin/sessions"
          className="text-xs font-mono text-muted-foreground hover:text-foreground underline transition-colors"
        >
          → View all sessions
        </a>
      </div>
    </div>
  );
}
