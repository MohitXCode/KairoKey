import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { LeaderboardClient } from "@/components/leaderboard/leaderboard-client";

export const metadata: Metadata = {
  title: "Leaderboard | KairoKey",
  description: "See the top typists on KairoKey. Compete globally by WPM across all modes.",
};

export default function LeaderboardPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <LeaderboardClient />
      </main>
      <Footer />
    </>
  );
}
