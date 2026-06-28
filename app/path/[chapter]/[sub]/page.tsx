import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { createClient } from "@/lib/supabase/server";
import { getChapter } from "@/lib/curriculum/chapters";
import { getSubChapter } from "@/lib/curriculum/sub-chapters";
import { unitForChapter } from "@/lib/curriculum/gates";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { SubChapterPractice } from "@/components/curriculum/sub-chapter-practice";
import { Lock } from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ chapter: string; sub: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapter, sub } = await params;
  const ch    = getChapter(parseInt(chapter));
  const subDef = getSubChapter(parseInt(chapter), parseInt(sub));
  if (!ch || !subDef) return { title: "Lesson Not Found | KairoKey" };
  return {
    title: `Ch ${ch.chapter} · Lesson ${subDef.sub}: ${subDef.title} | The Path | KairoKey`,
    description: `Practice lesson ${subDef.sub} of Chapter ${ch.chapter} (${ch.title}) in KairoKey's structured typing curriculum.`,
  };
}

export default async function SubChapterPage({ params }: Props) {
  const { chapter: chapterStr, sub: subStr } = await params;
  const chapterNum = parseInt(chapterStr);
  const subNum     = parseInt(subStr);

  if (isNaN(chapterNum) || chapterNum < 1 || chapterNum > 100) notFound();
  if (isNaN(subNum) || subNum < 1 || subNum > 10) notFound();

  const chapterDef = getChapter(chapterNum);
  if (!chapterDef) notFound();

  const subDef = getSubChapter(chapterNum, subNum);
  if (!subDef) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/signin?next=/path/${chapterNum}/${subNum}`);
  }

  // Load progress
  const { data: progress } = await supabase
    .from("curriculum_progress")
    .select("unlocked_chapters, current_chapter, unlocked_subs")
    .eq("user_id", user.id)
    .single();

  const unlocked: number[] = progress?.unlocked_chapters ?? [1];
  const currentChapter     = progress?.current_chapter   ?? 1;
  const unlockedSubs       = (progress?.unlocked_subs as Record<string, number[]>) ?? {};

  // Chapter access check
  const chapterAccessible = unlocked.includes(chapterNum) || chapterNum === 1 || chapterNum <= currentChapter;
  if (!chapterAccessible) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-16 flex items-center justify-center">
          <div className="text-center p-8">
            <Lock size={40} className="text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Chapter {chapterNum} Locked</h1>
            <p className="text-muted-foreground text-sm mb-4">
              Complete all lessons in the previous chapter first.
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

  // Sub-chapter access check
  const subsForChapter = unlockedSubs[String(chapterNum)] ?? [1];
  if (!subsForChapter.includes(subNum)) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background pt-16 flex items-center justify-center">
          <div className="text-center p-8">
            <Lock size={40} className="text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Lesson {subNum} Locked</h1>
            <p className="text-muted-foreground text-sm mb-4">
              Complete Lesson {subNum - 1} first to unlock this lesson.
            </p>
            <Link href={`/path/${chapterNum}`} className="text-primary hover:underline text-sm">
              ← Back to Chapter {chapterNum}
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const unit = unitForChapter(chapterNum);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16 pb-24">
        <div className="container-main max-w-2xl py-8">

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mb-6 flex-wrap">
            <Link href="/path" className="hover:text-foreground transition">The Path</Link>
            <span>/</span>
            <span>Unit {unit}</span>
            <span>/</span>
            <Link href={`/path/${chapterNum}`} className="hover:text-foreground transition">
              Chapter {chapterNum}
            </Link>
            <span>/</span>
            <span className="text-foreground">Lesson {subNum}</span>
          </div>

          {/* Header */}
          <div className="mb-8">
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">
              {chapterDef.title} · Lesson {subNum} of 10
            </p>
            <h1 className="text-2xl font-bold tracking-tight">{subDef.title}</h1>
          </div>

          {/* Practice */}
          <SubChapterPractice
            subDef={subDef}
            chapterTitle={chapterDef.title}
          />

        </div>
      </main>
      <Footer />
    </>
  );
}
