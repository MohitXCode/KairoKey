import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "KairoKey Privacy Policy — how we collect, use, and protect your data.",
};

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="container-main py-12 md:py-20 max-w-3xl">
          <h1 className="page-h1 mb-3">Privacy Policy</h1>
          <p className="eyebrow mb-10">Last updated: June 2025</p>

          <div className="flex flex-col gap-8">
            <section>
              <h2 className="section-h2 mb-3">What We Collect</h2>
              <p className="text-muted-foreground leading-relaxed">
                KairoKey collects the following data when you use the Service:
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-muted-foreground text-sm pl-4">
                <li className="flex gap-2"><span className="text-foreground">—</span> Account information (email, display name, persona preference)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Typing session data (WPM, accuracy, duration, mode)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Keystroke timing data (per-character latency, finger assignment, error rate)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Ghost session replay data (keystroke timing sequence for personal-best sessions)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Topics you&apos;ve searched for in &quot;Learn While You Type&quot; mode</li>
              </ul>
              <p className="mt-3 text-muted-foreground leading-relaxed text-sm">
                We do <strong className="text-foreground">not</strong> collect the actual content of what you type beyond what&apos;s required
                for session diagnostics. We do not use third-party advertising trackers.
              </p>
            </section>

            <section>
              <h2 className="section-h2 mb-3">How We Use It</h2>
              <p className="text-muted-foreground leading-relaxed">
                Your data is used exclusively to power KairoKey features:
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-muted-foreground text-sm pl-4">
                <li className="flex gap-2"><span className="text-foreground">—</span> Generating personalized AI coaching from Groq / Mistral</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Displaying your progress on the Dashboard</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Storing ghost session personal bests for replay</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> Caching topic-based passages to reduce API costs</li>
              </ul>
            </section>

            <section>
              <h2 className="section-h2 mb-3">Third-Party Services</h2>
              <p className="text-muted-foreground leading-relaxed">
                KairoKey uses the following third-party services, each with their own privacy policies:
              </p>
              <ul className="mt-3 flex flex-col gap-2 text-muted-foreground text-sm pl-4">
                <li className="flex gap-2"><span className="text-foreground">—</span> <strong className="text-foreground">Supabase</strong> — authentication and database (supabase.com/privacy)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> <strong className="text-foreground">Groq</strong> — AI text generation (groq.com/privacy)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> <strong className="text-foreground">Mistral AI</strong> — AI fallback (mistral.ai/privacy)</li>
                <li className="flex gap-2"><span className="text-foreground">—</span> <strong className="text-foreground">Tavily</strong> — topic research (tavily.com/privacy)</li>
              </ul>
              <p className="mt-3 text-muted-foreground text-sm leading-relaxed">
                Prompts sent to Groq/Mistral are sanitized to remove personal identifiers before transmission.
              </p>
            </section>

            <section>
              <h2 className="section-h2 mb-3">Data Retention & Deletion</h2>
              <p className="text-muted-foreground leading-relaxed">
                Your data is retained as long as your account exists. You can export all your data at any time from
                Settings → Data Rights. You can also permanently delete your account and all associated data from the
                same page — deletion is immediate and irreversible.
              </p>
            </section>

            <section>
              <h2 className="section-h2 mb-3">Security</h2>
              <p className="text-muted-foreground leading-relaxed">
                Sessions are stored in httpOnly, Secure, SameSite=Lax cookies — never in localStorage.
                All database access is gated by Supabase Row Level Security policies. API keys are server-side only.
                For full details, see our{" "}
                <a href="/security" className="underline hover:text-foreground transition-colors">Security Policy</a>.
              </p>
            </section>

            <section>
              <h2 className="section-h2 mb-3">Contact</h2>
              <p className="text-muted-foreground leading-relaxed">
                For privacy questions or data requests, contact{" "}
                <a href="mailto:privacy@kairokey.app" className="underline hover:text-foreground transition-colors">
                  privacy@kairokey.app
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
