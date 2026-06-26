import type { Metadata } from "next";
import { InterviewInterface } from "@/components/typing/interview-interface";
import { Navbar } from "@/components/ui/navbar";

export const metadata: Metadata = {
  title: "Interview Simulation",
  description: "Timed typing interview simulation — coding problems, system design, and short-answer prompts with keystroke telemetry.",
};

interface InterviewPageProps {
  searchParams: Promise<{ category?: string; difficulty?: string }>;
}

export default async function InterviewPage({ searchParams }: InterviewPageProps) {
  const params = await searchParams;
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <InterviewInterface
          category={params.category as "algorithm" | "system-design" | "short-answer" | "debugging" | undefined}
          difficulty={params.difficulty as "easy" | "medium" | "hard" | undefined}
        />
      </main>
    </>
  );
}
