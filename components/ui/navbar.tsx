"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Keyboard } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/test", label: "Practice" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/test?mode=interview", label: "Interview Sim" },
  { href: "/test?mode=ghost", label: "Race Ghost" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on route change
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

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
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "px-3 py-1.5 rounded text-sm font-medium transition-colors duration-150 focus-ring",
                    pathname === href || pathname.startsWith(href.split("?")[0] + "/")
                      ? "text-foreground bg-accent"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Right side: theme toggle only */}
          <div className="flex items-center gap-2">
            <ThemeToggle />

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
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center px-3 py-2.5 rounded text-sm font-medium transition-colors",
                    pathname === href
                      ? "text-foreground bg-accent"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
