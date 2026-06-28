import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { PathMap } from "@/components/curriculum/path-map";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "The Path | KairoKey",
  description:
    "KairoKey's 100-chapter structured typing curriculum. Master home row, full alphabet, numbers, punctuation, symbols, code, and beyond.",
};

export default async function PathPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let unlockedChapters = [1];
  let currentChapter   = 1;
  let graduatedAt: string | null = null;

  if (user) {
    const { data: progress } = await supabase
      .from("curriculum_progress")
      .select("unlocked_chapters, current_chapter, graduated_at")
      .eq("user_id", user.id)
      .single();

    if (progress) {
      unlockedChapters = progress.unlocked_chapters ?? [1];
      currentChapter   = progress.current_chapter   ?? 1;
      graduatedAt      = progress.graduated_at      ?? null;
    }
  }

  const clearedCount = unlockedChapters.filter(c => c <= 100).length;
  const pct          = Math.round((clearedCount / 100) * 100);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16 pb-24">
        <div className="container-main max-w-3xl py-12">

          {/* Header */}
          <div className="text-center mb-10">
            <p className="eyebrow mb-2">Structured Learning</p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3">
              The Path
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto text-sm leading-relaxed">
              100 chapters, 10 units — from your very first keystroke to real‑world mastery.
              Each chapter unlocks the next. No skipping, no shortcuts.
            </p>
          </div>

          {/* Progress bar */}
          {user && (
            <div className="mb-8">
              <div className="flex justify-between text-xs font-mono text-muted-foreground mb-1.5">
                <span>Chapter {currentChapter} of 100</span>
                <span>{pct}% complete</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {/* CTA if not logged in */}
          {!user && (
            <div className="mb-8 p-4 rounded-xl border border-border/40 bg-card/50 text-center text-sm text-muted-foreground">
              <BookOpen size={16} className="inline mr-2 opacity-60" />
              <Link href="/auth/signin" className="text-primary hover:underline">Sign in</Link>{" "}
              to track your progress across all 100 chapters.
            </div>
          )}

          {/* Map */}
          <PathMap
            unlockedChapters={unlockedChapters}
            currentChapter={currentChapter}
            graduatedAt={graduatedAt}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
