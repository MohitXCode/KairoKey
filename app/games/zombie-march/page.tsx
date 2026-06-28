import type { Metadata } from "next";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import ZombieMarchGame from "@/components/games/zombie-march";

export const metadata: Metadata = {
  title: "Zombie March | Games | KairoKey",
  description:
    "Typing game: zombies march toward your base — type their word to stop them. Survive as many waves as you can.",
};

export default function ZombieMarchPage() {
  return (
    <>
      <Navbar />
      <ZombieMarchGame />
      <Footer />
    </>
  );
}
