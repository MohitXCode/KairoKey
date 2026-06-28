import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { Shield, Lock, Server, Eye } from "lucide-react";

export const metadata: Metadata = {
  title: "Security",
  description: "KairoKey security practices — how we protect your account and data.",
};

const PILLARS = [
  {
    icon: Lock,
    title: "Auth & Sessions",
    items: [
      "httpOnly, Secure, SameSite=Lax cookies — no localStorage auth tokens",
      "Session refresh handled server-side via proxy route",
      "Password strength enforcement (12+ chars, top-1000 blocklist)",
      "Account deletion requires password re-confirmation",
    ],
  },
  {
    icon: Server,
    title: "API & Backend",
    items: [
      "All API routes verify the session server-side before any data access",
      "Rate limiting: 20 AI calls/hour per user, 60 corpus requests/hour",
      "All request bodies validated with Zod before processing",
      "Prompt injection prevention via sanitizeForPrompt()",
    ],
  },
  {
    icon: Shield,
    title: "HTTP Security Headers",
    items: [
      "Content-Security-Policy — restricts script/style/connect sources",
      "Strict-Transport-Security — HTTPS enforced for 2 years",
      "X-Frame-Options: DENY — clickjacking prevention",
      "X-Content-Type-Options: nosniff",
      "Referrer-Policy: strict-origin-when-cross-origin",
    ],
  },
  {
    icon: Eye,
    title: "Database",
    items: [
      "Row Level Security (RLS) enabled on all tables",
      "Users can only read/write their own data",
      "Admin operations use a separate service-role key, server-side only",
      "Cascade delete: account removal clears all related rows atomically",
    ],
  },
];

export default function SecurityPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="container-main py-12 md:py-20 max-w-3xl">
          <h1 className="page-h1 mb-3">Security</h1>
          <p className="text-muted-foreground mb-10 max-w-xl leading-relaxed">
            KairoKey is built with security-first principles. Here&apos;s how we protect
            your account and data.
          </p>

          <div className="grid gap-6 sm:grid-cols-2">
            {PILLARS.map(({ icon: Icon, title, items }) => (
              <div key={title} className="border border-border rounded p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <Icon size={16} className="text-muted-foreground" />
                  <h2 className="font-medium text-sm">{title}</h2>
                </div>
                <ul className="flex flex-col gap-2">
                  {items.map((item) => (
                    <li key={item} className="text-xs text-muted-foreground flex gap-2 leading-relaxed">
                      <span className="text-foreground shrink-0 mt-0.5">—</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 border-t border-border pt-8">
            <h2 className="section-h2 mb-3">Report a Vulnerability</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you discover a security issue, please report it responsibly — do not open
              a public GitHub issue. Contact us at{" "}
              <a href="mailto:mohitxcode@gmail.com" className="underline hover:text-foreground transition-colors">
                mohitxcode@gmail.com
              </a>
              . We follow coordinated disclosure and aim to respond within 48 hours.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
