import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { createClient } from "@/lib/supabase/server";
import { getChapter } from "@/lib/curriculum/chapters";
import { BOSS_CHAPTERS, wpmGateForChapter, ACCURACY_GATES, unitForChapter } from "@/lib/curriculum/gates";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ChapterPractice } from "@/components/curriculum/chapter-practice";
import { Crown, Lock } from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ chapter: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapter } = await params;
  const ch = getChapter(parseInt(chapter));
  if (!ch) return { title: "Chapter Not Found | KairoKey" };
  return {
    title: `Chapter ${ch.chapter}: ${ch.title} | The Path | KairoKey`,
    description: `Practice Unit ${ch.unit} Chapter ${ch.chapter} of The Path — KairoKey's 100-chapter structured typing curriculum.`,
  };
}

export default async function ChapterPage({ params }: Props) {
  const { chapter: chapterStr } = await params;
  const chapterNum = parseInt(chapterStr);

  if (isNaN(chapterNum) || chapterNum < 1 || chapterNum > 100) {
    notFound();
  }

  const chapterDef = getChapter(chapterNum);
  if (!chapterDef) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/signin?next=/path/${chapterNum}`);
  }

  // Load progress and enforce access
  const { data: progress } = await supabase
    .from("curriculum_progress")
    .select("unlocked_chapters, current_chapter, chapter_attempts")
    .eq("user_id", user.id)
    .single();

  const unlocked: number[] = progress?.unlocked_chapters ?? [1];
  const currentChapter     = progress?.current_chapter   ?? 1;
  const chapterAttempts    = (progress?.chapter_attempts as Record<string, { difficulty: string; accuracy: number; wpm: number; cleared: boolean; attempted_at: string; keyboard_fallback_used?: boolean }[]>) ?? {};

  const isUnlocked = unlocked.includes(chapterNum) || chapterNum === 1 || chapterNum <= currentChapter;

  if (!isUnlocked) {
    // Show locked state instead of 404
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-16 flex items-center justify-center">
          <div className="text-center p-8">
            <Lock size={40} className="text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Chapter {chapterNum} Locked</h1>
            <p className="text-muted-foreground text-sm mb-4">
              Complete Chapter {chapterNum - 1} at Medium difficulty to unlock this chapter.
            </p>
            <Link href="/path" className="text-primary hover:underline text-sm">
              ← Back to The Path
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const isBoss   = BOSS_CHAPTERS.has(chapterNum);
  const unit     = unitForChapter(chapterNum);
  const wpmGate  = wpmGateForChapter(chapterNum);
  const myAttempts = chapterAttempts[String(chapterNum)] ?? [];

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16 pb-24">
        <div className="container-main max-w-2xl py-8">

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mb-6">
            <Link href="/path" className="hover:text-foreground transition">The Path</Link>
            <span>/</span>
            <span>Unit {unit}</span>
            <span>/</span>
            <span className="text-foreground">Chapter {chapterNum}</span>
          </div>

          {/* Chapter header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              {isBoss && <Crown size={20} className="text-amber-400" />}
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
                Unit {unit} · Chapter {chapterNum} of 100
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">{chapterDef.title}</h1>
            {isBoss && (
              <p className="text-sm text-amber-500 font-mono">
                Boss chapter — single clean attempt required to advance.
                {wpmGate && ` Must reach ${wpmGate} WPM.`}
              </p>
            )}
            {!isBoss && wpmGate && (
              <p className="text-xs text-muted-foreground font-mono">
                Hard mode requires {wpmGate} WPM gate.
              </p>
            )}
          </div>

          {/* Gates info */}
          {!isBoss && (
            <div className="grid grid-cols-3 gap-3 mb-8">
              {(["easy", "medium", "hard"] as const).map(diff => (
                <div key={diff} className="rounded-xl border border-border/40 bg-card/50 p-3 text-center">
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1">
                    {diff}
                  </p>
                  <p className="text-sm font-bold">{ACCURACY_GATES[diff]}%</p>
                  <p className="text-[10px] text-muted-foreground">accuracy</p>
                  {diff === "easy" && (
                    <p className="text-[9px] text-muted-foreground/60 mt-1">no progression gate</p>
                  )}
                  {diff === "medium" && (
                    <p className="text-[9px] text-primary/70 mt-1">2 passes to unlock next</p>
                  )}
                  {diff === "hard" && wpmGate && (
                    <p className="text-[9px] text-orange-400/70 mt-1">{wpmGate} WPM required</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Practice interface */}
          <ChapterPractice
            chapterDef={chapterDef}
            isBoss={isBoss}
            wpmGate={wpmGate}
            myAttempts={myAttempts}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
