import type { Metadata } from "next";
import { ComposeInterface } from "@/components/typing/compose-interface";
import { Navbar } from "@/components/ui/navbar";

export const metadata: Metadata = {
  title: "Compose Under Load",
  description: "Open-ended composition mode — write your own solution from scratch under full keystroke telemetry.",
};

export default function ComposePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <ComposeInterface />
      </main>
    </>
  );
}
