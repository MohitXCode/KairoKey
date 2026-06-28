import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import BombSquadGame from "@/components/games/bomb-squad";

export const metadata: Metadata = {
  title: "Bomb Squad | Games | KairoKey",
  description:
    "Typing game: defuse ticking bombs by typing their words before time runs out. Wave-based, high stakes, endlessly replayable.",
};

export default function BombSquadPage() {
  return (
    <>
      <Navbar />
      <BombSquadGame />
      <Footer />
    </>
  );
}
