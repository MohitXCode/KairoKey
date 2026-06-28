import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import WordRainGame from "@/components/games/word-rain";

export const metadata: Metadata = {
  title: "Word Rain | Games | KairoKey",
  description:
    "Typing game: destroy falling words before they hit the ground. 3 lives. Speed increases as your score climbs.",
};

export default function WordRainPage() {
  return (
    <>
      <Navbar />
      <WordRainGame />
    </>
  );
}
