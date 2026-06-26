import type { Metadata } from "next";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export const metadata: Metadata = {
  title: "Set Up Your Profile",
  description: "Choose your typing persona and get personalized AI coaching.",
};

export default function OnboardingPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-2xl">
        <div className="mb-10 text-center">
          <h1 className="font-display text-4xl mb-2">How do you type?</h1>
          <p className="text-muted-foreground">
            Choose your persona. KairoKey adapts density, typography, and
            coaching tone to match how you work.
          </p>
        </div>
        <OnboardingForm />
      </div>
    </main>
  );
}
