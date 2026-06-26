import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getUserDetail } from "@/lib/admin/queries";
import { ArrowLeft, Mail, Calendar, Clock, Zap, Target } from "lucide-react";

export const metadata: Metadata = { title: "User Detail | Admin | KairoKey" };
export const dynamic = "force-dynamic";

function fmt(dateStr: string | null | undefined) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fmtMs(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile, sessions, ghosts } = await getUserDetail(id);

  if (!user) notFound();

  const avgWpm = sessions.length
    ? sessions.reduce((s, r) => s + Number(r.wpm), 0) / sessions.length
    : null;
  const bestWpm = sessions.length
    ? Math.max(...sessions.map((s) => Number(s.wpm)))
    : null;
  const avgAccuracy = sessions.length
    ? sessions.reduce((s, r) => s + Number(r.accuracy), 0) / sessions.length
    : null;

  return (
    <div className="p-8 max-w-5xl">
      {/* Back */}
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6b6560] hover:text-[#e8e4e0] transition-colors mb-6"
      >
        <ArrowLeft size={12} />
        Back to users
      </Link>

      {/* User header */}
      <div className="border border-[#2a2724] bg-[#141210] rounded p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-display text-[#e8e4e0] mb-1">
              {profile?.display_name || "No display name"}
            </h1>
            <div className="flex items-center gap-2">
              <Mail size={12} className="text-[#4a4540]" />
              <span className="text-sm font-mono text-[#9a948e]">{user.email}</span>
            </div>
          </div>
          <span className="text-[10px] font-mono bg-[#2a2724] text-[#9a948e] px-2 py-1 rounded capitalize">
            {profile?.persona ?? "coder"}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[#1e1b18]">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-[#4a4540] uppercase tracking-widest">Joined</span>
            <div className="flex items-center gap-1.5">
              <Calendar size={11} className="text-[#6b6560]" />
              <span className="text-xs font-mono text-[#9a948e]">{fmt(profile?.created_at)}</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-[#4a4540] uppercase tracking-widest">Last sign-in</span>
            <div className="flex items-center gap-1.5">
              <Clock size={11} className="text-[#6b6560]" />
              <span className="text-xs font-mono text-[#9a948e]">{fmt(user.last_sign_in_at)}</span>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-[#4a4540] uppercase tracking-widest">User ID</span>
            <span className="text-[11px] font-mono text-[#4a4540] truncate">{user.id}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-[#4a4540] uppercase tracking-widest">Email confirmed</span>
            <span className="text-xs font-mono text-[#9a948e]">
              {user.email_confirmed_at ? "Yes" : "No"}
            </span>
          </div>
        </div>
      </div>

      {/* Performance stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="border border-[#2a2724] bg-[#141210] rounded p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">Sessions</span>
            <Clock size={12} className="text-[#4a4540]" />
          </div>
          <span className="text-2xl font-display text-[#e8e4e0]">{sessions.length}</span>
        </div>
        <div className="border border-[#2a2724] bg-[#141210] rounded p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">Avg WPM</span>
            <Zap size={12} className="text-[#4a4540]" />
          </div>
          <span className="text-2xl font-display text-[#e8e4e0]">
            {avgWpm ? Math.round(avgWpm * 10) / 10 : "—"}
          </span>
        </div>
        <div className="border border-[#2a2724] bg-[#141210] rounded p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">Best WPM</span>
            <Target size={12} className="text-[#4a4540]" />
          </div>
          <span className="text-2xl font-display text-[#e8e4e0]">
            {bestWpm ? Math.round(bestWpm * 10) / 10 : "—"}
          </span>
        </div>
      </div>

      {/* WPM history chart */}
      {sessions.length > 0 && (
        <div className="border border-[#2a2724] bg-[#141210] rounded p-5 mb-6">
          <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest block mb-4">
            WPM History (last 30 sessions)
          </span>
          <div className="flex items-end gap-1 h-16">
            {sessions
              .slice(0, 30)
              .reverse()
              .map((s, i) => {
                const max = Math.max(...sessions.map((x) => Number(x.wpm)), 1);
                const pct = (Number(s.wpm) / max) * 100;
                return (
                  <div
                    key={s.id ?? i}
                    className="flex-1 bg-[#2a2724] hover:bg-[#4a4540] rounded-sm transition-colors"
                    style={{ height: `${Math.max(pct, 6)}%` }}
                    title={`${s.wpm} WPM · ${s.mode}`}
                  />
                );
              })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[#4a4540] mt-2">
            <span>oldest</span>
            <span>avg {avgAccuracy ? `${Math.round(avgAccuracy * 10) / 10}% acc` : ""}</span>
            <span>newest</span>
          </div>
        </div>
      )}

      {/* Ghost sessions */}
      {ghosts.length > 0 && (
        <div className="border border-[#2a2724] bg-[#141210] rounded p-5 mb-6">
          <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest block mb-4">
            Personal Bests (Ghost Records)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ghosts.map((g) => (
              <div key={g.id} className="bg-[#0f0e0c] border border-[#2a2724] rounded p-3">
                <div className="text-[10px] font-mono text-[#4a4540] capitalize mb-1">{g.mode} · {g.persona}</div>
                <div className="text-lg font-display text-[#e8e4e0]">{g.wpm}</div>
                <div className="text-[10px] font-mono text-[#4a4540]">WPM</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sessions table */}
      <div className="border border-[#2a2724] rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-[#2a2724] bg-[#141210]">
          <span className="text-[10px] font-mono text-[#6b6560] uppercase tracking-widest">
            Session History ({sessions.length})
          </span>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#1e1b18] bg-[#0f0e0c]">
              {["Mode", "WPM", "Accuracy", "Duration", "Chars", "AI Coach", "Date"].map((h) => (
                <th
                  key={h}
                  className="text-left px-4 py-2.5 text-[10px] font-mono text-[#4a4540] tracking-widest uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sessions.map((s, i) => (
              <tr
                key={s.id}
                className={`border-b border-[#1a1714] hover:bg-[#1a1714] transition-colors ${
                  i % 2 === 0 ? "bg-[#111009]" : "bg-[#0f0e0c]"
                }`}
              >
                <td className="px-4 py-2.5 font-mono text-[#9a948e] capitalize">{s.mode}</td>
                <td className="px-4 py-2.5 font-mono text-[#e8e4e0] font-medium">{s.wpm}</td>
                <td className="px-4 py-2.5 font-mono text-[#9a948e]">{s.accuracy}%</td>
                <td className="px-4 py-2.5 font-mono text-[#6b6560]">{fmtMs(s.duration_ms)}</td>
                <td className="px-4 py-2.5 font-mono text-[#6b6560]">{s.char_count}</td>
                <td className="px-4 py-2.5 font-mono text-[#4a4540] max-w-xs truncate">
                  {s.coach_summary ? s.coach_summary.slice(0, 60) + "…" : "—"}
                </td>
                <td className="px-4 py-2.5 font-mono text-[#4a4540]">
                  {new Date(s.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center font-mono text-[#4a4540]">
                  No sessions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
