import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your free KairoKey account and start diagnosing your typing.",
};

export default function SignupPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl mb-1">Start diagnosing</h1>
          <p className="text-sm text-muted-foreground">
            Create your KairoKey account — free forever.
          </p>
        </div>
        <SignupForm />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <a
            href="/login"
            className="text-foreground underline underline-offset-4 hover:no-underline"
          >
            Sign in
          </a>
        </p>
      </div>
    </main>
  );
}
