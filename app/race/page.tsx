import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { RaceLobby } from "@/components/race/race-lobby";

export const metadata: Metadata = {
  title: "Race | KairoKey",
  description: "Real-time multiplayer typing races. Compete live with other typists and see who's fastest.",
};

export default async function RacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/race");

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <RaceLobby currentUserId={user.id} />
      </main>
      <Footer />
    </>
  );
}
