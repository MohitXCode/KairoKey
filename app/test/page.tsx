import type { Metadata } from "next";
import { TypingInterface } from "@/components/typing/typing-interface";
import { Navbar } from "@/components/ui/navbar";

export const metadata: Metadata = {
  title: "Practice",
  description: "AI-adaptive typing practice. Choose your mode and let KairoKey diagnose your keystrokes.",
};

interface TestPageProps {
  searchParams: Promise<{ mode?: string; topic?: string; lang?: string }>;
}

export default async function TestPage({ searchParams }: TestPageProps) {
  const params = await searchParams;
  const mode = params.mode ?? "code";
  const topic = params.topic;
  const lang = params.lang ?? "javascript";

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16" id="main-content">
        <TypingInterface mode={mode} topic={topic} language={lang} />
      </main>
    </>
  );
}
