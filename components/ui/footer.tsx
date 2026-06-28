import Link from "next/link";
import { Keyboard, Globe } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

/* ─── Social icon SVGs ──────────────────────────────────────────── */
function XIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function GitHubIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

const CREATOR_LINKS = [
  { id: "twitter", href: "https://x.com/mohitxcode",           icon: <XIcon />,           label: "mohitxcode on X" },
  { id: "github",  href: "https://github.com/MohitXCode",      icon: <GitHubIcon />,      label: "mohitxcode on GitHub" },
  { id: "web",     href: "https://mohitxcode.space",            icon: <Globe size={13} />, label: "mohitxcode.space" },
] as const;

/* ─── Link groups ───────────────────────────────────────────────── */
const PRODUCT_LINKS = [
  { href: "/test",               label: "Practice" },
  { href: "/race",               label: "Race" },
  { href: "/games",              label: "Games" },
  { href: "/learn",              label: "Learn" },
  { href: "/path",               label: "The Path" },
  { href: "/exam",               label: "Final Exam" },
  { href: "/test?mode=interview", label: "Interview Sim" },
  { href: "/test?mode=quote",    label: "Quote Mode" },
  { href: "/leaderboard",        label: "Leaderboard" },
  { href: "/certificate",        label: "Certificate" },
  { href: "/dashboard",          label: "Dashboard" },
  { href: "/about",              label: "About" },
];

const ACCOUNT_LINKS = [
  { href: "/login",       label: "Sign in" },
  { href: "/signup",      label: "Sign up" },
  { href: "/settings",    label: "Settings" },
  { href: "/onboarding",  label: "Onboarding" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms",   label: "Terms of Service" },
  { href: "/security", label: "Security" },
];

/* ─── Component (async server component — reads auth) ───────────── */
export async function Footer() {
  // Silently check auth — no redirect, just feature-flag the columns
  let isLoggedIn = false;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    isLoggedIn = !!user;
  } catch {
    // Supabase unavailable (e.g. build time) — default to logged-out view
  }

  return (
    <footer className="border-t border-border" role="contentinfo">
      <div className="container-main">

        {/* ── Upper: brand + columns ── */}
        <div className={`py-12 grid gap-8 ${isLoggedIn ? "grid-cols-1 md:grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 group mb-4"
              aria-label="KairoKey home"
            >
              <div className="w-7 h-7 rounded-sm border border-border flex items-center justify-center bg-primary">
                <Keyboard size={14} className="text-primary-foreground" />
              </div>
              <span className="font-display text-lg tracking-tight">KairoKey</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-[200px]">
              Every keystroke, diagnosed.
            </p>
            <p className="text-xs text-muted-foreground/60 mt-4">
              AI-powered by Groq &amp; Mistral.
            </p>
          </div>

          {/* PRODUCT + ACCOUNT — hidden when logged in */}
          {!isLoggedIn && (
            <>
              <LinkGroup title="Product" links={PRODUCT_LINKS} />
              <LinkGroup title="Account" links={ACCOUNT_LINKS} />
            </>
          )}

          {/* LEGAL — always shown */}
          <LinkGroup title="Legal" links={LEGAL_LINKS} />
        </div>

        {/* ── Lower: creator credit + copyright ── */}
        <div className="border-t border-border py-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            {/* KairoKey wordmark */}
            <Link href="/" className="flex items-center gap-1.5 group focus-outline-none" aria-label="KairoKey">
              <div className="w-5 h-5 rounded-[3px] border border-border flex items-center justify-center bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <Keyboard size={11} className="text-primary" />
              </div>
              <span className="font-display text-sm tracking-tight text-foreground">KairoKey</span>
            </Link>

            <span className="text-muted-foreground/40 select-none">·</span>

            {/* Creator credit */}
            <span className="text-xs text-muted-foreground font-sans">
              Built with{" "}
              <span className="text-red-400" aria-hidden="true">&#x2665;</span>{" "}
              by{" "}
              <a href="https://mohitxcode.space" target="_blank" rel="noopener noreferrer" className="font-mono text-foreground/80 hover:text-foreground transition-colors underline-offset-2 hover:underline">
                mohitxcode
              </a>
            </span>

            {/* Social icons */}
            <div className="flex items-center gap-1">
              {CREATOR_LINKS.map(({ id, href, icon, label }) => (
                <a
                  key={id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="inline-flex items-center justify-center w-6 h-6 rounded text-muted-foreground/50 hover:text-foreground hover:bg-accent transition-colors"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} KairoKey. Type with intent.
          </p>
        </div>

      </div>
    </footer>
  );
}

/* ─── Tiny helper ───────────────────────────────────────────────── */
function LinkGroup({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="eyebrow mb-4">{title}</p>
      <ul className="flex flex-col gap-2.5" role="list">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-150"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
