import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { CertificateCard } from "@/components/certificate/certificate-card";
import { generateCertId } from "@/lib/certificate";

export const metadata: Metadata = {
  title: "Typing Certificate | KairoKey",
  description:
    "Download your official KairoKey typing speed certificate. Share your WPM achievement on LinkedIn or your resume.",
};

export default async function CertificatePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/certificate");

  // Profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, longest_streak")
    .eq("user_id", user.id)
    .single();

  // All sessions → compute averages
  const { data: sessions } = await supabase
    .from("typing_sessions")
    .select("wpm, accuracy")
    .eq("user_id", user.id);

  const sessionList   = sessions ?? [];
  const totalSessions = sessionList.length;

  const avgWpm = totalSessions > 0
    ? Math.round(sessionList.reduce((s, x) => s + x.wpm, 0) / totalSessions)
    : 0;
  const avgAccuracy = totalSessions > 0
    ? Math.round(sessionList.reduce((s, x) => s + x.accuracy, 0) / totalSessions)
    : 0;

  const name     = profile?.display_name || (user.user_metadata?.display_name as string) || "Guest Explorer";
  // Cert ID — deterministic, no DB row created
  const certId   = generateCertId(user.id);
  // Date from the SERVER clock — never trust the client device's date
  const issueDate = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="container-main py-8 md:py-12 flex flex-col gap-8">
          <div>
            <h1 className="page-h1">Your Certificate</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Based on your average across all sessions. Verify at{" "}
              <span className="font-mono text-foreground">kairokey.space/verify</span>
            </p>
          </div>

          <CertificateCard
            name={name}
            wpm={avgWpm}
            accuracy={avgAccuracy}
            totalSessions={totalSessions}
            longestStreak={profile?.longest_streak ?? 0}
            certId={certId}
            issueDate={issueDate}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
