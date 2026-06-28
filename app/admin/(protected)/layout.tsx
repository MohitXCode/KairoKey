import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/admin/session";
import { adminLogoutAction } from "@/app/admin/login/actions";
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
  { href: "/admin/users",     label: "Users",     icon: Users },
  { href: "/admin/sessions",  label: "Sessions",  icon: Activity },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  if (!session) redirect("/admin/login");
  if (!session.totpVerified) redirect("/admin/login/setup-2fa");

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* ── Sidebar ─────────────────────────────────────────── */}
      <aside className="w-56 shrink-0 border-r border-border flex flex-col bg-background">
        {/* Logo */}
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-border">
          <div className="w-6 h-6 rounded-sm border border-border flex items-center justify-center bg-muted">
            <Keyboard size={12} className="text-foreground" />
          </div>
          <span className="font-display text-sm text-foreground">KairoKey</span>
          <span className="ml-auto text-[10px] font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded">
            ADMIN
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 flex flex-col gap-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors text-muted-foreground hover:text-foreground hover:bg-accent"
            >
              <Icon size={14} />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom: user + logout */}
        <div className="border-t border-border p-3 flex flex-col gap-2">
          {/* Admin info */}
          <div className="flex items-center gap-2 px-2 py-1">
            <Shield size={11} className="text-muted-foreground shrink-0" />
            <span className="text-[11px] text-muted-foreground truncate font-mono">
              {session.adminId}
            </span>
          </div>

          {/* Logout */}
          <form action={adminLogoutAction}>
            <button
              type="submit"
              className="flex items-center gap-2 px-2 py-1.5 w-full rounded text-xs text-muted-foreground hover:text-foreground hover:bg-accent transition-colors font-mono"
            >
              <LogOut size={12} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* ── Content ─────────────────────────────────────────── */}
      <main className="flex-1 min-w-0 overflow-auto bg-muted/30 text-foreground">
        {children}
      </main>
    </div>
  );
}
