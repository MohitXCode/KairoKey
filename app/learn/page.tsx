import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { LessonsClient } from "@/components/learn/lessons-client";
import type { CompletedLesson } from "@/lib/lessons";

export const metadata: Metadata = {
  title: "Learn to Type | KairoKey",
  description: "Structured typing lessons from beginner to advanced. Master home row, numbers, punctuation, and code operators.",
};

export default async function LearnPage() {
  let completedLessons: CompletedLesson[] = [];

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("completed_lessons")
        .eq("user_id", user.id)
        .single();

      if (data?.completed_lessons) {
        completedLessons = data.completed_lessons as CompletedLesson[];
      }
    }
  } catch {
    // Supabase unavailable — show lessons unlocked for first one
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <LessonsClient initialCompleted={completedLessons} />
      </main>
      <Footer />
    </>
  );
}
