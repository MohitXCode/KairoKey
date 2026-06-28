import type { Metadata } from "next";
import Link from "next/link";
import { getAllUsers } from "@/lib/admin/queries";
import { Search, Download } from "lucide-react";

export const metadata: Metadata = { title: "Users | Admin | KairoKey" };
export const dynamic = "force-dynamic";

const PERSONA_BADGE: Record<string, string> = {
  coder:  "bg-blue-900/40 text-blue-300",
  office: "bg-amber-900/40 text-amber-300",
  school: "bg-emerald-900/40 text-emerald-300",
};

function fmt(dateStr: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10));
  const search = sp.q ?? "";
  const perPage = 20;

  const { users, total } = await getAllUsers(page, perPage, search);
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-display text-[#e8e4e0] mb-1">Users</h1>
          <p className="text-sm text-[#6b6560] font-mono">
            {total.toLocaleString()} registered accounts
          </p>
        </div>
        <a
          href="/api/admin/export-users"
          download
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#2a2724] bg-[#1a1714] text-xs font-mono text-[#9a948e] hover:text-[#e8e4e0] hover:border-[#4a4540] transition-colors"
          id="admin-export-users-csv"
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
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4a4540]"
          />
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by email or name…"
            className="w-full pl-8 pr-3 py-2 text-sm bg-[#141210] border border-[#2a2724] rounded text-[#e8e4e0] placeholder-[#4a4540] focus:outline-none focus:ring-1 focus:ring-[#4a4540] font-mono"
          />
        </div>
      </form>

      {/* Table */}
      <div className="border border-[#2a2724] rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#2a2724] bg-[#141210]">
              {["User", "Persona", "Sessions", "Avg WPM", "Best WPM", "Joined", "Last Active", ""].map(
                (h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 text-[10px] font-mono text-[#6b6560] tracking-widest uppercase"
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
                  className="px-4 py-10 text-center text-sm text-[#4a4540] font-mono"
                >
                  No users found.
                </td>
              </tr>
            )}
            {users.map((u, i) => (
              <tr
                key={u.id}
                className={`border-b border-[#1e1b18] hover:bg-[#1a1714] transition-colors ${
                  i % 2 === 0 ? "bg-[#111009]" : "bg-[#0f0e0c]"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[#e8e4e0] font-medium text-xs">
                      {u.display_name || "—"}
                    </span>
                    <span className="text-[#6b6560] text-[11px] font-mono">
                      {u.email}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded capitalize ${
                      PERSONA_BADGE[u.persona] ?? "bg-[#2a2724] text-[#9a948e]"
                    }`}
                  >
                    {u.persona}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#9a948e] font-mono text-xs">
                  {u.session_count}
                </td>
                <td className="px-4 py-3 text-[#9a948e] font-mono text-xs">
                  {u.avg_wpm ?? "—"}
                </td>
                <td className="px-4 py-3 text-[#e8e4e0] font-mono text-xs font-medium">
                  {u.best_wpm ?? "—"}
                </td>
                <td className="px-4 py-3 text-[#6b6560] font-mono text-xs">
                  {fmt(u.created_at)}
                </td>
                <td className="px-4 py-3 text-[#6b6560] font-mono text-xs">
                  {fmt(u.last_sign_in_at)}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/users/${u.id}`}
                    className="text-[10px] font-mono text-[#6b6560] hover:text-[#e8e4e0] underline transition-colors"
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
          <span className="text-xs font-mono text-[#4a4540]">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <a
                href={`?page=${page - 1}${search ? `&q=${search}` : ""}`}
                className="px-3 py-1.5 text-xs font-mono border border-[#2a2724] rounded text-[#9a948e] hover:text-[#e8e4e0] hover:bg-[#1e1b18] transition-colors"
              >
                ← Prev
              </a>
            )}
            {page < totalPages && (
              <a
                href={`?page=${page + 1}${search ? `&q=${search}` : ""}`}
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
