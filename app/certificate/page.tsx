import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { CertificateCard } from "@/components/certificate/certificate-card";

export const metadata: Metadata = {
  title: "Typing Certificate | KairoKey",
  description: "Download your official KairoKey typing speed certificate. Share your WPM achievement on LinkedIn or your resume.",
};

export default async function CertificatePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/certificate");

  // Fetch profile for display name + personal bests
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, personal_bests, current_streak, longest_streak")
    .eq("user_id", user.id)
    .single();

  // Fetch the best session ever (highest WPM)
  const { data: bestSession } = await supabase
    .from("typing_sessions")
    .select("wpm, accuracy, mode, created_at")
    .eq("user_id", user.id)
    .order("wpm", { ascending: false })
    .limit(1)
    .single();

  // Fetch total sessions count
  const { count: totalSessions } = await supabase
    .from("typing_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const name        = profile?.display_name ?? user.email?.split("@")[0] ?? "Typist";
  const bestWpm     = bestSession?.wpm     ?? 0;
  const bestAcc     = bestSession?.accuracy ?? 0;
  const bestMode    = bestSession?.mode    ?? "practice";
  const sessionDate = bestSession?.created_at ?? new Date().toISOString();

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="container-main py-8 md:py-12 flex flex-col gap-8">
          <div>
            <h1 className="page-h1">Your Certificate</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Based on your best session. Share on LinkedIn or download as PNG.
            </p>
          </div>

          <CertificateCard
            name={name}
            wpm={Math.round(bestWpm)}
            accuracy={Math.round(bestAcc)}
            mode={bestMode}
            sessionDate={sessionDate}
            totalSessions={totalSessions ?? 0}
            longestStreak={profile?.longest_streak ?? 0}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
