import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import SpeedBurstGame from "@/components/games/speed-burst";

export const metadata: Metadata = {
  title: "Speed Burst | Games | KairoKey",
  description:
    "Typing game: type as many words as possible in 60 seconds. Difficulty ramps as your score climbs.",
};

export default function SpeedBurstPage() {
  return (
    <>
      <Navbar />
      <SpeedBurstGame />
    </>
  );
}
