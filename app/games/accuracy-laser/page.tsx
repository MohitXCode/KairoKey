import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import AccuracyLaserGame from "@/components/games/accuracy-laser";

export const metadata: Metadata = {
  title: "Accuracy Laser | Games | KairoKey",
  description:
    "Typing game: build the longest combo by hitting every character correctly. One miss and the streak resets.",
};

export default function AccuracyLaserPage() {
  return (
    <>
      <Navbar />
      <AccuracyLaserGame />
    </>
  );
}
