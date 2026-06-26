import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your KairoKey account to access your typing dashboard and AI coaching.",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl mb-1">Welcome back</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to KairoKey — type with intent.
          </p>
        </div>
        <LoginForm />
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <a
            href="/signup"
            className="text-foreground underline underline-offset-4 hover:no-underline"
          >
            Sign up free
          </a>
        </p>
      </div>
    </main>
  );
}
