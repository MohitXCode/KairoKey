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
    month:  "short",
    day:    "numeric",
    hour:   "2-digit",
    minute: "2-digit",
  });
}

function fmtMs(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

const MODE_COLOR: Record<string, string> = {
  code:      "bg-blue-100 text-blue-700",
  academic:  "bg-purple-100 text-purple-700",
  casual:    "bg-emerald-100 text-emerald-700",
  syntax:    "bg-amber-100 text-amber-700",
  topic:     "bg-cyan-100 text-cyan-700",
  interview: "bg-rose-100 text-rose-700",
  compose:   "bg-indigo-100 text-indigo-700",
  custom:    "bg-teal-100 text-teal-700",
  quote:     "bg-orange-100 text-orange-700",
  lesson:    "bg-sky-100 text-sky-700",
  office:    "bg-amber-100 text-amber-700",
};

export default async function AdminSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const page       = Math.max(1, parseInt(sp.page ?? "1", 10));
  const modeFilter = sp.mode ?? "";
  const perPage    = 25;

  const { sessions, total } = await getAllSessions(page, perPage, modeFilter);
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-display text-foreground mb-1">Sessions</h1>
          <p className="text-sm text-muted-foreground font-mono">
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
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:text-foreground hover:bg-accent"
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
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            {m}
          </a>
        ))}
      </div>

      {/* Table */}
      <div className="border border-border rounded-xl overflow-hidden bg-background">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {["User", "Mode", "WPM", "Accuracy", "Duration", "Chars", "Coach", "Date"].map((h) => (
                <th
                  key={h}
                  className="text-left px-4 py-3 text-[10px] font-mono text-muted-foreground tracking-widest uppercase"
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
                  className="px-4 py-10 text-center font-mono text-muted-foreground"
                >
                  No sessions found.
                </td>
              </tr>
            )}
            {sessions.map((s, i) => (
              <tr
                key={s.id}
                className={`border-b border-border/50 hover:bg-accent/50 transition-colors ${
                  i % 2 === 0 ? "bg-background" : "bg-muted/20"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <a
                      href={`/admin/users/${s.user_id}`}
                      className="font-mono text-foreground hover:text-primary transition-colors underline"
                    >
                      {s.display_name || s.user_email.split("@")[0]}
                    </a>
                    <span className="text-[10px] font-mono text-muted-foreground/60">
                      {s.user_email}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded capitalize ${
                      MODE_COLOR[s.mode] ?? "bg-muted text-muted-foreground"
                    }`}
                  >
                    {s.mode}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-foreground font-semibold">{s.wpm}</td>
                <td className="px-4 py-3 font-mono text-muted-foreground">{s.accuracy}%</td>
                <td className="px-4 py-3 font-mono text-muted-foreground">{fmtMs(s.duration_ms)}</td>
                <td className="px-4 py-3 font-mono text-muted-foreground">{s.char_count}</td>
                <td className="px-4 py-3 font-mono text-muted-foreground/60 max-w-[140px] truncate">
                  {s.coach_summary ? s.coach_summary.slice(0, 50) + "…" : "—"}
                </td>
                <td className="px-4 py-3 font-mono text-muted-foreground/60 whitespace-nowrap">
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
          <span className="text-xs font-mono text-muted-foreground">
            Page {page} of {totalPages} · {total} total
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <a
                href={`?page=${page - 1}${modeFilter ? `&mode=${modeFilter}` : ""}`}
                className="px-3 py-1.5 text-xs font-mono border border-border rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`?page=${page + 1}${modeFilter ? `&mode=${modeFilter}` : ""}`}
                className="px-3 py-1.5 text-xs font-mono border border-border rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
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
