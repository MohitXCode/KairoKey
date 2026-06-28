import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import LavaClimbGame from "@/components/games/lava-climb";

export const metadata: Metadata = {
  title: "Lava Climb | Games | KairoKey",
  description:
    "Typing game: type words to climb rungs while lava rises beneath you. How high can you go before it catches you?",
};

export default function LavaClimbPage() {
  return (
    <>
      <Navbar />
      <LavaClimbGame />
      <Footer />
    </>
  );
}
