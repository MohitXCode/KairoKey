"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, Keyboard, User, User2, LayoutDashboard, Settings, LogOut, Lock } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { createClient } from "@/lib/supabase/client";

// Links visible to everyone (no auth required)
const PUBLIC_LINKS = [
  { href: "/test", label: "Practice" },
] as const;

// Links that require authentication — shown but locked for guests
const AUTH_LINKS = [
  { href: "/race",        label: "Race" },
  { href: "/games",       label: "Games" },
  { href: "/learn",       label: "Learn" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/dashboard",   label: "Dashboard" },
] as const;

import { IS_AUTH_DISABLED } from "@/lib/auth/guest-mode";

export function Navbar() {
  const pathname    = usePathname();
  const router      = useRouter();
  const [scrolled, setScrolled]     = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [authed, setAuthed]         = React.useState<boolean | null>(IS_AUTH_DISABLED ? true : null); // null = loading

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => { setMobileOpen(false); }, [pathname]);

  // Check auth state via /api/me (already cached by most pages)
  React.useEffect(() => {
    if (IS_AUTH_DISABLED) {
      setAuthed(true);
      return;
    }
    fetch("/api/me")
      .then(r => r.json())
      .then(({ email }: { email: string | null }) => setAuthed(!!email))
      .catch(() => setAuthed(false));
  }, []);

  const handleAuthLink = (e: React.MouseEvent, href: string) => {
    if (!IS_AUTH_DISABLED && !authed) {
      e.preventDefault();
      router.push(`/login?next=${encodeURIComponent(href)}`);
      return;
    }
    // Force hard reload when clicking current page
    if (pathname === href || pathname.startsWith(href + "/")) {
      e.preventDefault();
      window.location.href = href;
    }
  };

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-50",
        "transition-all duration-300",
        scrolled ? "navbar-glass" : "bg-transparent border-b border-transparent"
      )}
      role="banner"
    >
      <div className="container-main">
        <nav
          className="flex items-center justify-between h-16"
          aria-label="Main navigation"
        >
          {/* Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus-ring rounded"
            aria-label="KairoKey home"
          >
            <div className="w-7 h-7 rounded-sm border border-border flex items-center justify-center bg-primary group-hover:bg-accent transition-colors">
              <Keyboard size={14} className="text-primary-foreground group-hover:text-foreground transition-colors" />
            </div>
            <span className="font-display text-lg tracking-tight text-foreground">
              KairoKey
            </span>
          </Link>

          {/* Desktop nav */}
          <ul className="hidden md:flex items-center gap-1" role="list">
            {/* Public links */}
            {PUBLIC_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={(e) => {
                    if (pathname === href || pathname.startsWith(href + "/")) {
                      e.preventDefault();
                      window.location.href = href;
                    }
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded text-sm font-medium transition-colors duration-150 focus-ring",
                    pathname === href || pathname.startsWith(href + "/")
                      ? "text-foreground bg-accent"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}

            {/* Auth-gated links */}
            {AUTH_LINKS.map(({ href, label }) => {
              const isActive  = pathname === href || pathname.startsWith(href + "/");
              const isLocked  = !IS_AUTH_DISABLED && authed === false; // locked only when confirmed not authed

              return (
                <li key={href}>
                  <a
                    href={href}
                    onClick={(e) => handleAuthLink(e, href)}
                    title={isLocked ? "Sign in to access" : undefined}
                    className={cn(
                      "relative inline-flex items-center gap-1 px-3 py-1.5 rounded text-sm font-medium transition-colors duration-150 focus-ring select-none",
                      isActive
                        ? "text-foreground bg-accent"
                        : isLocked
                          ? "text-muted-foreground/40 cursor-pointer hover:text-muted-foreground/60"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    {isLocked && <Lock size={10} className="opacity-50" />}
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu onAuthChange={setAuthed} />

            {/* Mobile toggle */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-ring"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
            >
              {mobileOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </nav>

        {/* Mobile menu */}
        <div
          id="mobile-menu"
          className={cn(
            "md:hidden overflow-hidden transition-all duration-300 ease-in-out",
            mobileOpen ? "max-h-96 pb-4" : "max-h-0"
          )}
          aria-hidden={!mobileOpen}
        >
          <ul className="flex flex-col gap-1 pt-2 border-t border-border" role="list">
            {/* Public links */}
            {PUBLIC_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={(e) => {
                    if (pathname === href || pathname.startsWith(href + "/")) {
                      e.preventDefault();
                      window.location.href = href;
                    }
                  }}
                  className={cn(
                    "flex items-center px-3 py-2.5 rounded text-sm font-medium transition-colors",
                    pathname === href ? "text-foreground bg-accent" : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}

            {/* Auth-gated mobile links */}
            {AUTH_LINKS.map(({ href, label }) => {
              const isLocked = !IS_AUTH_DISABLED && authed === false;
              return (
                <li key={href}>
                  <a
                    href={href}
                    onClick={(e) => handleAuthLink(e, href)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2.5 rounded text-sm font-medium transition-colors",
                      isLocked
                        ? "text-muted-foreground/40 cursor-pointer"
                        : pathname === href
                          ? "text-foreground bg-accent"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    {isLocked && <Lock size={11} className="opacity-40" />}
                    {label}
                    {isLocked && <span className="ml-auto text-[10px] font-mono opacity-40">Sign in</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </header>
  );
}

// ── User avatar + dropdown ─────────────────────────────────────────────────
function UserMenu({ onAuthChange }: { onAuthChange: (v: boolean) => void }) {
  const [email, setEmail]             = React.useState<string | null>(null);
  const [displayName, setDisplayName] = React.useState<string | null>(null);
  const [open, setOpen]               = React.useState(false);

  React.useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then(({ email: e, displayName: dn }: { email: string | null; displayName: string | null }) => {
        setEmail(e);
        setDisplayName(dn);
        onAuthChange(!!e);
      })
      .catch(() => { setEmail(null); onAuthChange(false); });
  }, [onAuthChange]);

  const initial = email ? email[0].toUpperCase() : null;

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          id="user-menu-trigger"
          aria-label="User menu"
          className={cn(
            "w-8 h-8 rounded-full border flex items-center justify-center text-xs font-mono font-semibold transition-colors focus-ring",
            open
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground"
          )}
        >
          {initial ? initial : <User size={14} />}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={8}
          align="end"
          className="z-50 min-w-[210px] rounded border border-border bg-card shadow-lg py-1 outline-none"
        >
          {/* Signed-in email header */}
          {email && (
            <div className="px-3 py-2.5 border-b border-border mb-1">
              <p className="text-[10px] eyebrow mb-0.5">Signed in as</p>
              <p className="text-xs font-mono text-foreground truncate">{email}</p>
            </div>
          )}

          <DropdownMenu.Item asChild>
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer outline-none"
            >
              <LayoutDashboard size={14} />
              Dashboard
            </Link>
          </DropdownMenu.Item>

          {displayName && (
            <DropdownMenu.Item asChild>
              <Link
                href={`/profile/${encodeURIComponent(displayName)}`}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer outline-none"
              >
                <User2 size={14} />
                My Profile
              </Link>
            </DropdownMenu.Item>
          )}

          <DropdownMenu.Item asChild>
            <Link
              href="/settings"
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer outline-none"
            >
              <Settings size={14} />
              Settings &amp; Data Rights
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          {email ? (
            <DropdownMenu.Item
              onSelect={handleSignOut}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors cursor-pointer outline-none"
            >
              <LogOut size={14} />
              Sign out
            </DropdownMenu.Item>
          ) : (
            <DropdownMenu.Item asChild>
              <Link
                href="/login"
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer outline-none"
              >
                <User size={14} />
                Sign in
              </Link>
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
