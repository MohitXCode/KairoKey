import type { Metadata } from "next";
import { TypingInterface } from "@/components/typing/typing-interface";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Practice",
  description: "AI-adaptive typing practice. Choose your mode and let KairoKey diagnose your keystrokes.",
};

/** Maps a saved persona to the best default typing mode */
function personaToMode(persona: string | null | undefined): string {
  switch (persona) {
    case "coder":   return "code";
    case "college": return "topic";
    case "school":  return "topic";
    default:        return "code";
  }
}

interface TestPageProps {
  searchParams: Promise<{ mode?: string; topic?: string; lang?: string }>;
}

export default async function TestPage({ searchParams }: TestPageProps) {
  const params = await searchParams;
  const lang = params.lang ?? "javascript";
  const topic = params.topic;

  // URL param always wins; otherwise use persona default
  let defaultMode = "code";
  if (!params.mode) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("persona")
        .eq("user_id", user.id)
        .single();
      defaultMode = personaToMode(profile?.persona);
    }
  }

  const mode = params.mode ?? defaultMode;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16" id="main-content">
        <TypingInterface mode={mode} topic={topic} language={lang} />
      </main>
      <Footer />
    </>
  );
}
