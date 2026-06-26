import Link from "next/link";
import { Keyboard, ExternalLink, Share2 } from "lucide-react";

const FOOTER_LINKS = {
  Product: [
    { href: "/test", label: "Practice" },
    { href: "/test?mode=interview", label: "Interview Sim" },
    { href: "/test?mode=ghost", label: "Race Your Ghost" },
    { href: "/dashboard", label: "Dashboard" },
  ],
  Account: [
    { href: "/login", label: "Sign in" },
    { href: "/signup", label: "Sign up" },
    { href: "/settings", label: "Settings" },
    { href: "/onboarding", label: "Onboarding" },
  ],
  Legal: [
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/security", label: "Security" },
  ],
} as const;

export function Footer() {
  return (
    <footer className="border-t border-border" role="contentinfo">
      <div className="container-main">
        {/* Upper: brand + links */}
        <div className="py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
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
              <span className="font-display text-lg tracking-tight">
                KairoKey
              </span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-[200px]">
              Every keystroke, diagnosed.
            </p>
            <p className="text-xs text-muted-foreground/60 mt-4">
              AI-powered by Groq &amp; Mistral.
            </p>
          </div>

          {/* Nav groups */}
          {(Object.keys(FOOTER_LINKS) as Array<keyof typeof FOOTER_LINKS>).map(
            (group) => (
              <div key={group}>
                <p className="eyebrow mb-4">{group}</p>
                <ul className="flex flex-col gap-2.5" role="list">
                  {FOOTER_LINKS[group].map(({ href, label }) => (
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
            )
          )}
        </div>

        {/* Lower: copyright */}
        <div className="border-t border-border py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} KairoKey. Type with intent.
          </p>
          <div className="flex items-center gap-3">
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="KairoKey on X (Twitter)"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <Share2 size={14} aria-hidden />
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="KairoKey on GitHub"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink size={14} aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
