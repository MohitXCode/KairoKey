import type { Metadata } from "next";
import Link from "next/link";
import { getAllUsers } from "@/lib/admin/queries";
import { Search, Download } from "lucide-react";

export const metadata: Metadata = { title: "Users | Admin | KairoKey" };
export const dynamic = "force-dynamic";

const PERSONA_BADGE: Record<string, string> = {
  coder:  "bg-blue-100 text-blue-700",
  office: "bg-amber-100 text-amber-700",
  school: "bg-emerald-100 text-emerald-700",
};

function fmt(dateStr: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day:   "numeric",
    year:  "numeric",
  });
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const page   = Math.max(1, parseInt(sp.page ?? "1", 10));
  const search = sp.q ?? "";
  const perPage = 20;

  const { users, total } = await getAllUsers(page, perPage, search);
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-display text-foreground mb-1">Users</h1>
          <p className="text-sm text-muted-foreground font-mono">
            {total.toLocaleString()} registered accounts
          </p>
        </div>
        <a
          href="/api/admin/export-users"
          download
          id="admin-export-users-csv"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-background text-xs font-mono text-muted-foreground hover:text-foreground hover:border-foreground/20 transition-colors"
        >
          <Download size={11} />
          Export CSV
        </a>
      </div>

      {/* Search */}
      <form method="GET" className="mb-5">
        <div className="relative max-w-xs">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50"
          />
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by email or name…"
            className="w-full pl-8 pr-3 py-2 text-sm bg-background border border-border rounded text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary font-mono"
          />
        </div>
      </form>

      {/* Table */}
      <div className="border border-border rounded-xl overflow-hidden bg-background">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {["User", "Persona", "Sessions", "Avg WPM", "Best WPM", "Joined", "Last Active", ""].map(
                (h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 text-[10px] font-mono text-muted-foreground tracking-widest uppercase"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-sm text-muted-foreground font-mono"
                >
                  No users found.
                </td>
              </tr>
            )}
            {users.map((u, i) => (
              <tr
                key={u.id}
                className={`border-b border-border/50 hover:bg-accent/50 transition-colors ${
                  i % 2 === 0 ? "bg-background" : "bg-muted/20"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-foreground font-medium text-xs">
                      {u.display_name || "—"}
                    </span>
                    <span className="text-muted-foreground text-[11px] font-mono">
                      {u.email}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded capitalize ${
                      PERSONA_BADGE[u.persona] ?? "bg-muted text-muted-foreground"
                    }`}
                  >
                    {u.persona}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                  {u.session_count}
                </td>
                <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                  {u.avg_wpm ?? "—"}
                </td>
                <td className="px-4 py-3 text-foreground font-mono text-xs font-medium">
                  {u.best_wpm ?? "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                  {fmt(u.created_at)}
                </td>
                <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                  {fmt(u.last_sign_in_at)}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/users/${u.id}`}
                    className="text-[10px] font-mono text-muted-foreground hover:text-foreground underline transition-colors"
                  >
                    View →
                  </Link>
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
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <a
                href={`?page=${page - 1}${search ? `&q=${search}` : ""}`}
                className="px-3 py-1.5 text-xs font-mono border border-border rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`?page=${page + 1}${search ? `&q=${search}` : ""}`}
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
