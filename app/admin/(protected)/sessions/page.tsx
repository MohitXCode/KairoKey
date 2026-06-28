import type { Metadata } from "next";
import { getAllSessions } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Sessions | Admin | KairoKey" };
export const dynamic = "force-dynamic";

const MODES = [
  "code", "academic", "casual", "syntax", "custom",
  "topic", "interview", "compose", "quote", "lesson", "office",
];

function fmt(dateStr: string) {
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fmtMs(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

const MODE_COLOR: Record<string, string> = {
  code:      "bg-blue-900/30 text-blue-300",
  academic:  "bg-purple-900/30 text-purple-300",
  casual:    "bg-emerald-900/30 text-emerald-300",
  syntax:    "bg-amber-900/30 text-amber-300",
  topic:     "bg-cyan-900/30 text-cyan-300",
  interview: "bg-rose-900/30 text-rose-300",
  compose:   "bg-indigo-900/30 text-indigo-300",
  custom:    "bg-teal-900/30 text-teal-300",
  quote:     "bg-orange-900/30 text-orange-300",
  lesson:    "bg-sky-900/30 text-sky-300",
  office:    "bg-amber-900/30 text-amber-300",
};

export default async function AdminSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10));
  const modeFilter = sp.mode ?? "";
  const perPage = 25;

  const { sessions, total } = await getAllSessions(page, perPage, modeFilter);
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-display text-[#e8e4e0] mb-1">Sessions</h1>
          <p className="text-sm text-[#6b6560] font-mono">
            {total.toLocaleString()} total sessions recorded
          </p>
        </div>
      </div>

      {/* Mode filter */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <a
          href="?page=1"
          className={`px-3 py-1.5 rounded text-xs font-mono border transition-colors ${
            !modeFilter
              ? "border-[#4a4540] bg-[#2a2724] text-[#e8e4e0]"
              : "border-[#2a2724] text-[#6b6560] hover:text-[#e8e4e0] hover:bg-[#1e1b18]"
          }`}
        >
          All
        </a>
        {MODES.map((m) => (
          <a
            key={m}
            href={`?page=1&mode=${m}`}
            className={`px-3 py-1.5 rounded text-xs font-mono border capitalize transition-colors ${
              modeFilter === m
                ? "border-[#4a4540] bg-[#2a2724] text-[#e8e4e0]"
                : "border-[#2a2724] text-[#6b6560] hover:text-[#e8e4e0] hover:bg-[#1e1b18]"
            }`}
          >
            {m}
          </a>
        ))}
      </div>

      {/* Table */}
      <div className="border border-[#2a2724] rounded overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#2a2724] bg-[#141210]">
              {["User", "Mode", "WPM", "Accuracy", "Duration", "Chars", "Coach", "Date"].map((h) => (
                <th
                  key={h}
                  className="text-left px-4 py-3 text-[10px] font-mono text-[#6b6560] tracking-widest uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sessions.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center font-mono text-[#4a4540]"
                >
                  No sessions found.
                </td>
              </tr>
            )}
            {sessions.map((s, i) => (
              <tr
                key={s.id}
                className={`border-b border-[#1a1714] hover:bg-[#1a1714] transition-colors ${
                  i % 2 === 0 ? "bg-[#111009]" : "bg-[#0f0e0c]"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <a
                      href={`/admin/users/${s.user_id}`}
                      className="font-mono text-[#9a948e] hover:text-[#e8e4e0] transition-colors underline"
                    >
                      {s.display_name || s.user_email.split("@")[0]}
                    </a>
                    <span className="text-[10px] font-mono text-[#4a4540]">
                      {s.user_email}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded capitalize ${
                      MODE_COLOR[s.mode] ?? "bg-[#2a2724] text-[#9a948e]"
                    }`}
                  >
                    {s.mode}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[#e8e4e0] font-medium">{s.wpm}</td>
                <td className="px-4 py-3 font-mono text-[#9a948e]">{s.accuracy}%</td>
                <td className="px-4 py-3 font-mono text-[#6b6560]">{fmtMs(s.duration_ms)}</td>
                <td className="px-4 py-3 font-mono text-[#6b6560]">{s.char_count}</td>
                <td className="px-4 py-3 font-mono text-[#4a4540] max-w-[140px] truncate">
                  {s.coach_summary ? s.coach_summary.slice(0, 50) + "…" : "—"}
                </td>
                <td className="px-4 py-3 font-mono text-[#4a4540] whitespace-nowrap">
                  {fmt(s.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs font-mono text-[#4a4540]">
            Page {page} of {totalPages} · {total} total
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <a
                href={`?page=${page - 1}${modeFilter ? `&mode=${modeFilter}` : ""}`}
                className="px-3 py-1.5 text-xs font-mono border border-[#2a2724] rounded text-[#9a948e] hover:text-[#e8e4e0] hover:bg-[#1e1b18] transition-colors"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`?page=${page + 1}${modeFilter ? `&mode=${modeFilter}` : ""}`}
                className="px-3 py-1.5 text-xs font-mono border border-[#2a2724] rounded text-[#9a948e] hover:text-[#e8e4e0] hover:bg-[#1e1b18] transition-colors"
              >
                Next →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
