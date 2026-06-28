import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { RaceRoom } from "@/components/race/race-room";

export const metadata: Metadata = {
  title: "Race Room | KairoKey",
  description: "Live typing race — type fast, type accurately, beat your opponents.",
};

interface Props {
  params: Promise<{ roomId: string }>;
}

export default async function RaceRoomPage({ params }: Props) {
  const { roomId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/race/${roomId}`);

  // Verify room exists
  const { data: room } = await supabase
    .from("race_rooms")
    .select("id, status")
    .eq("id", roomId)
    .single();

  if (!room) notFound();

  // Auto-join if not already a participant
  const { data: existing } = await supabase
    .from("race_participants")
    .select("id")
    .eq("room_id", roomId)
    .eq("user_id", user.id)
    .single();

  if (!existing && room.status === "waiting") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", user.id)
      .single();

    await supabase.from("race_participants").upsert({
      room_id:      roomId,
      user_id:      user.id,
      display_name: profile?.display_name || user.email?.split("@")[0] || "Racer",
    }, { onConflict: "room_id,user_id" });
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <div className="container-main py-8 md:py-12">
          <RaceRoom roomId={roomId} currentUserId={user.id} />
        </div>
      </main>
      <Footer />
    </>
  );
}
