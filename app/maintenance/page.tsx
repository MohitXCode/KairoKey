import type { Metadata } from "next";
import Link from "next/link";
import { Keyboard } from "lucide-react";

export const metadata: Metadata = {
  title: "Under Maintenance | KairoKey",
  description: "KairoKey is temporarily down for maintenance. We'll be back shortly.",
  robots: { index: false, follow: false },
};

export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 relative overflow-hidden">

      {/* Subtle grid background */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        aria-hidden="true"
      />

      {/* Glow blob */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-[0.04] blur-3xl pointer-events-none"
        style={{ background: "var(--foreground)" }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-lg">

        {/* Logo */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 mb-16 group"
          aria-label="KairoKey home"
        >
          <div className="w-9 h-9 rounded-sm border border-border flex items-center justify-center bg-primary group-hover:opacity-80 transition-opacity">
            <Keyboard size={18} className="text-primary-foreground" />
          </div>
          <span
            className="text-2xl tracking-tight text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            KairoKey
          </span>
        </Link>

        {/* Status badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border text-xs font-mono text-muted-foreground mb-10">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          Under Maintenance
        </div>

        {/* Headline */}
        <h1
          className="text-5xl md:text-6xl font-normal leading-[0.95] tracking-tight mb-8"
          style={{ fontFamily: "var(--font-display)" }}
        >
          We&apos;ll be back<br />
          <em>shortly.</em>
        </h1>

        {/* Description */}
        <p className="text-muted-foreground leading-relaxed mb-12 max-w-sm">
          KairoKey is temporarily offline for scheduled maintenance. Your typing
          data is safe — we&apos;re just making things better.
        </p>

        {/* Divider */}
        <div className="w-12 h-px bg-border mb-10" />

        {/* Contact line */}
        <p className="text-xs font-mono text-muted-foreground/60">
          Questions?{" "}
          <a
            href="mailto:mohitxcode@gmail.com"
            className="text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2 decoration-dotted"
          >
            mohitxcode@gmail.com
          </a>
        </p>

      </div>

      {/* Bottom wordmark */}
      <p className="absolute bottom-6 text-xs font-mono text-muted-foreground/40">
        © {new Date().getFullYear()} KairoKey · Type with intent.
      </p>

    </div>
  );
}
