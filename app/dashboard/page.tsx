import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GUEST_PROFILE } from "@/lib/auth/guest-mode";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your KairoKey typing statistics, progress charts, and AI coaching history.",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();

  // Fetch profile (now includes streak + PBs), last 30 sessions, and a year of activity timestamps
  const [profileResult, sessionsResult, activityResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("typing_sessions")
      .select("id, mode, persona, wpm, accuracy, duration_ms, char_count, coach_summary, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
    // Lightweight query — only timestamps, no heavy columns
    supabase
      .from("typing_sessions")
      .select("created_at")
      .eq("user_id", user.id)
      .gte("created_at", oneYearAgo)
      .order("created_at", { ascending: true }),
  ]);

  const activityDates = (activityResult.data ?? []).map((r) => r.created_at);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <DashboardClient
          profile={profileResult.data ?? GUEST_PROFILE}
          sessions={sessionsResult.data ?? []}
          userId={user.id}
          activityDates={activityDates}
        />
      </main>
      <Footer />
    </>
  );
}
