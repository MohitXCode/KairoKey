import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/admin/session";
import { adminLogoutAction } from "@/app/admin/login/actions";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  LayoutDashboard,
  Users,
  Activity,
  Shield,
  LogOut,
  Keyboard,
} from "lucide-react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/sessions", label: "Sessions", icon: Activity },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // Not logged in at all
  if (!session) redirect("/admin/login");

  // Logged in but TOTP not yet verified
  if (!session.totpVerified) redirect("/admin/login/setup-2fa");

  return (
    <div className="min-h-screen flex bg-[#0f0e0c]">
      {/* ── Sidebar (always dark) ─────────────────────────────── */}
      <aside className="w-56 shrink-0 border-r border-[#2a2724] flex flex-col bg-[#141210]">
        {/* Logo */}
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-[#2a2724]">
          <div className="w-6 h-6 rounded-sm border border-[#3a3530] flex items-center justify-center bg-[#1e1b18]">
            <Keyboard size={12} className="text-[#e8e4e0]" />
          </div>
          <span className="font-display text-sm text-[#e8e4e0]">KairoKey</span>
          <span className="ml-auto text-[10px] font-mono bg-[#2a2724] text-[#9a948e] px-1.5 py-0.5 rounded">
            ADMIN
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 flex flex-col gap-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors text-[#9a948e] hover:text-[#e8e4e0] hover:bg-[#1e1b18]"
            >
              <Icon size={14} />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom: theme toggle + user + logout */}
        <div className="border-t border-[#2a2724] p-3 flex flex-col gap-2">
          {/* Theme toggle row */}
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-mono text-[#4a4540] tracking-widest uppercase">
              Theme
            </span>
            <ThemeToggle className="w-7 h-7 border-[#2a2724] text-[#6b6560] hover:text-[#e8e4e0] hover:bg-[#1e1b18]" />
          </div>

          {/* Admin info */}
          <div className="flex items-center gap-2 px-2 py-1">
            <Shield size={11} className="text-[#6b6560] shrink-0" />
            <span className="text-[11px] text-[#6b6560] truncate font-mono">
              {session.adminId}
            </span>
          </div>

          {/* Logout */}
          <form action={adminLogoutAction}>
            <button
              type="submit"
              className="flex items-center gap-2 px-2 py-1.5 w-full rounded text-xs text-[#6b6560] hover:text-[#e8e4e0] hover:bg-[#1e1b18] transition-colors font-mono"
            >
              <LogOut size={12} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* ── Content area (theme-aware) ─────────────────────────── */}
      <main className="flex-1 min-w-0 overflow-auto bg-background text-foreground">
        {children}
      </main>
    </div>
  );
}
