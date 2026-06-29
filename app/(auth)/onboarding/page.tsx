import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export const metadata: Metadata = {
  title: "Set Up Your Profile",
  description: "Personalise KairoKey — choose your persona, set your WPM goal, and get AI-powered coaching tailored to you.",
};

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Guard: must be logged in
  if (!user) redirect("/login");

  // If they already completed onboarding, go to dashboard
  if (user.user_metadata?.onboarding_completed) {
    redirect("/dashboard");
  }

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ?? "";

  return (
    <main
      className="min-h-screen flex items-center justify-center px-4 py-16 relative"
      style={{
        background:
          "radial-gradient(ellipse 80% 60% at 50% 0%, oklch(0.15 0.04 290 / 0.35), transparent 70%), var(--background)",
      }}
    >
      <div className="w-full max-w-2xl">
        {/* Brand header */}
        <div className="mb-8 flex items-center justify-center gap-2">
          <span className="font-mono text-sm text-muted-foreground tracking-widest uppercase">
            KairoKey
          </span>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border border-border bg-card/60 backdrop-blur-sm p-8 sm:p-10"
          style={{
            boxShadow:
              "0 0 0 1px var(--border), 0 24px 64px -16px rgba(0,0,0,0.4)",
          }}
        >
          <OnboardingForm displayName={displayName} />
        </div>
      </div>
    </main>
  );
}
