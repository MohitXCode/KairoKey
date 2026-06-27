import Link from "next/link";
import { Keyboard, Globe } from "lucide-react";

/* ─── Social icon SVGs (inline, no extra deps) ───────────────────────── */
function XIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622Zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function GitHubIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

/* ─── Social links config ─────────────────────────────────────────────── */
const CREATOR_LINKS = [
  {
    id: "twitter-x",
    label: "𝕏 Twitter",
    href: "https://x.com/mohitxcode",
    icon: <XIcon size={13} />,
    ariaLabel: "mohitxcode on X (Twitter)",
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/mohitxcode",
    icon: <GitHubIcon size={13} />,
    ariaLabel: "mohitxcode on GitHub",
  },
  {
    id: "website",
    label: "mohitxcode.space",
    href: "https://mohitxcode.space",
    icon: <Globe size={13} />,
    ariaLabel: "mohitxcode personal website",
  },
] as const;

const FOOTER_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/security", label: "Security" },
] as const;

/* ─── Component ───────────────────────────────────────────────────────── */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="w-full border-t border-border bg-background/80 backdrop-blur-sm"
      role="contentinfo"
      aria-label="Site footer"
    >
      <div className="container-main py-4">
        {/* Main row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">

          {/* Left — wordmark + built-by */}
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
            {/* Keyboard icon + name */}
            <Link
              href="/"
              className="flex items-center gap-2 group focus-ring rounded"
              aria-label="KairoKey home"
            >
              <div className="w-5 h-5 rounded-[3px] border border-border flex items-center justify-center bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <Keyboard size={11} className="text-primary" />
              </div>
              <span className="font-display text-sm tracking-tight text-foreground">
                KairoKey
              </span>
            </Link>

            {/* Divider */}
            <span className="text-muted-foreground/40 select-none hidden sm:inline">·</span>

            {/* Built-by credit */}
            <span className="text-xs text-muted-foreground font-sans">
              Built with{" "}
              <span className="text-red-400" aria-hidden="true">♥</span>{" "}
              by{" "}
              <a
                href="https://mohitxcode.space"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-foreground/80 hover:text-foreground transition-colors underline underline-offset-2 decoration-dotted decoration-muted-foreground/40 hover:decoration-foreground/40"
                aria-label="mohitxcode personal website"
              >
                mohitxcode
              </a>
            </span>

            {/* Social icon buttons */}
            <div className="flex items-center gap-1" role="list" aria-label="Creator social links">
              {CREATOR_LINKS.map(({ id, href, icon, ariaLabel, label }) => (
                <a
                  key={id}
                  id={`footer-${id}`}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={ariaLabel}
                  title={label}
                  className="inline-flex items-center justify-center w-6 h-6 rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-150 focus-ring"
                  role="listitem"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          {/* Right — legal links + copyright */}
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-end">
            <nav aria-label="Footer legal links">
              <ul className="flex items-center gap-3" role="list">
                {FOOTER_LINKS.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <span className="text-muted-foreground/40 select-none hidden sm:inline">·</span>
            <p className="text-xs text-muted-foreground/60 font-mono">
              © {year}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
