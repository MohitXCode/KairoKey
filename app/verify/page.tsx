import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { parseCertId, verifyCertId } from "@/lib/certificate";
import { ShieldCheck, ShieldX, Search } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Verify Certificate | KairoKey",
  description: "Verify the authenticity of a KairoKey typing speed certificate.",
};

interface Props {
  searchParams: Promise<{ id?: string }>;
}

// ── Result display ───────────────────────────────────────────────
async function VerifyResult({ rawId }: { rawId: string }) {
  const parsed = parseCertId(rawId);

  if (!parsed) {
    return (
      <ResultCard valid={false} message="Invalid certificate ID format." />
    );
  }

  const supabase = await createClient();

  // Find user by UUID prefix using a range query.
  // UUID format: {prefix8}-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  // All UUIDs with the same first 8 hex chars fall between these two bounds.
  const prefix = parsed.userPrefix.toLowerCase();
  const lowerBound = `${prefix}-0000-0000-0000-000000000000`;
  const upperBound = `${prefix}-ffff-ffff-ffff-ffffffffffff`;

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, display_name, longest_streak, persona")
    .gte("user_id", lowerBound)
    .lte("user_id", upperBound);

  if (!profiles || profiles.length === 0) {
    return (
      <ResultCard valid={false} message="No user found for this certificate ID." />
    );
  }

  // Try each candidate (usually just one) — verify HMAC
  let validProfile: (typeof profiles)[0] | null = null;
  for (const p of profiles) {
    if (verifyCertId(rawId.toUpperCase(), p.user_id, parsed.yearMonth)) {
      validProfile = p;
      break;
    }
  }

  if (!validProfile) {
    return (
      <ResultCard valid={false} message="Certificate signature is invalid or has been tampered with." />
    );
  }

  // Compute stats live from typing_sessions
  const { data: sessions } = await supabase
    .from("typing_sessions")
    .select("wpm, accuracy")
    .eq("user_id", validProfile.user_id);

  const list     = sessions ?? [];
  const total    = list.length;
  const avgWpm   = total > 0 ? Math.round(list.reduce((s, x) => s + x.wpm, 0) / total) : 0;
  const avgAcc   = total > 0 ? Math.round(list.reduce((s, x) => s + x.accuracy, 0) / total) : 0;

  const [yr, mo] = [parsed.yearMonth.slice(0, 4), parsed.yearMonth.slice(4)];
  const issuedLabel = new Date(`${yr}-${mo}-01`).toLocaleDateString("en-US", {
    month: "long", year: "numeric",
  });

  return (
    <ResultCard valid={true}>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl border border-border bg-muted flex items-center justify-center font-display font-bold text-2xl">
            {validProfile.display_name?.slice(0, 2).toUpperCase() ?? "?"}
          </div>
          <div>
            <p className="font-display font-bold text-xl">{validProfile.display_name}</p>
            <p className="text-xs font-mono text-muted-foreground mt-0.5">
              Certificate issued {issuedLabel}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Avg WPM",    value: avgWpm },
            { label: "Avg Accuracy", value: `${avgAcc}%` },
            { label: "Sessions",   value: total },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-lg border border-border bg-card/60 p-3 text-center">
              <p className="font-mono font-bold text-xl">{value}</p>
              <p className="text-[10px] font-mono text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Cert ID */}
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 flex flex-col gap-1">
          <p className="text-[10px] font-mono text-muted-foreground">Certificate ID</p>
          <p className="font-mono text-sm tracking-wider">{rawId.toUpperCase()}</p>
        </div>
      </div>
    </ResultCard>
  );
}

// ── Shared result card wrapper ───────────────────────────────────
function ResultCard({
  valid,
  message,
  children,
}: {
  valid: boolean;
  message?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`rounded-xl border p-6 flex flex-col gap-4 ${
      valid
        ? "border-emerald-500/30 bg-emerald-500/5"
        : "border-destructive/30 bg-destructive/5"
    }`}>
      <div className="flex items-center gap-3">
        {valid
          ? <ShieldCheck className="text-emerald-400" size={24} />
          : <ShieldX className="text-destructive" size={24} />}
        <p className="font-display font-bold text-lg">
          {valid ? "Certificate Verified ✓" : "Certificate Invalid"}
        </p>
      </div>
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
      {children}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────
export default async function VerifyPage({ searchParams }: Props) {
  const { id } = await searchParams;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="container-main py-12 max-w-xl flex flex-col gap-8">
          <div>
            <h1 className="page-h1">Verify Certificate</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Enter the certificate ID printed on a KairoKey certificate to check its authenticity.
            </p>
          </div>

          {/* Search form */}
          <form method="GET" action="/verify" className="flex gap-2">
            <input
              name="id"
              type="text"
              defaultValue={id ?? ""}
              placeholder="KK-3F2A8B1C-202606-A4B9C2D1"
              spellCheck={false}
              autoComplete="off"
              className="flex-1 font-mono text-sm h-10 rounded border border-border bg-input px-3 placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Search size={14} />
              Verify
            </button>
          </form>

          {/* Result */}
          {id && <VerifyResult rawId={id} />}

          {/* Footer note */}
          <p className="text-xs font-mono text-muted-foreground text-center pt-4 border-t border-border">
            Certificates are cryptographically signed by KairoKey.{" "}
            <Link href="/certificate" className="underline underline-offset-2 hover:text-foreground">
              Get your certificate →
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
