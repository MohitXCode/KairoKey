import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { PublicProfile } from "@/components/profile/public-profile";
import { createClient } from "@/lib/supabase/server";

interface Props {
  params: Promise<{ username: string }>;
}

// ── Data fetch ─────────────────────────────────────────────────
async function getPublicProfileData(username: string) {
  const supabase = await createClient();
  const decoded  = decodeURIComponent(username);

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id, display_name, persona, current_streak, longest_streak")
    .ilike("display_name", decoded)
    .single();

  if (!profile) return null;

  const { data: sessions } = await supabase
    .from("typing_sessions")
    .select("wpm, accuracy, mode, created_at")
    .eq("user_id", profile.user_id)
    .order("created_at", { ascending: false })
    .limit(90);

  const sessionList = sessions ?? [];
  const wpmTrend    = sessionList.slice(0, 30).reverse().map(s => ({ wpm: s.wpm, date: s.created_at }));

  const modeMap: Record<string, number[]> = {};
  for (const s of sessionList) {
    if (!modeMap[s.mode]) modeMap[s.mode] = [];
    modeMap[s.mode].push(s.wpm);
  }
  const modeBests = Object.entries(modeMap)
    .map(([mode, wpms]) => ({ mode, bestWpm: Math.max(...wpms), count: wpms.length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const totalSessions = sessionList.length;
  const avgWpm        = totalSessions > 0 ? Math.round(sessionList.reduce((s, x) => s + x.wpm, 0) / totalSessions) : 0;
  const bestWpm       = totalSessions > 0 ? Math.max(...sessionList.map(s => s.wpm)) : 0;
  const avgAccuracy   = totalSessions > 0 ? Math.round(sessionList.reduce((s, x) => s + x.accuracy, 0) / totalSessions) : 0;

  return {
    username:      profile.display_name,
    persona:       profile.persona,
    currentStreak: profile.current_streak,
    longestStreak: profile.longest_streak,
    totalSessions,
    avgWpm,
    bestWpm,
    avgAccuracy,
    wpmTrend,
    modeBests,
  };
}

// ── Dynamic metadata ───────────────────────────────────────────
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfileData(username);
  if (!data) return { title: "Profile not found | KairoKey" };

  return {
    title: `${data.username} | KairoKey`,
    description: `${data.username} types at ${data.bestWpm} WPM best. View their KairoKey profile.`,
    openGraph: {
      title: `${data.username} | KairoKey`,
      description: `Best WPM: ${data.bestWpm} · ${data.totalSessions} sessions · ${data.currentStreak}-day streak`,
      type: "profile",
    },
    twitter: {
      card: "summary",
      title: `${data.username} | KairoKey`,
      description: `Best WPM: ${data.bestWpm} · ${data.totalSessions} sessions`,
    },
  };
}

// ── Page ───────────────────────────────────────────────────────
export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const data = await getPublicProfileData(username);
  if (!data) notFound();

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <PublicProfile data={data} />
      </main>
      <Footer />
    </>
  );
}
