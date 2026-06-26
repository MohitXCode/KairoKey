import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Set New Password",
  description: "Set a new password for your KairoKey account.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-4 py-16">
        <div className="w-full max-w-sm text-center">
          <h1 className="font-display text-3xl mb-4">Invalid link</h1>
          <p className="text-sm text-muted-foreground mb-6">
            This reset link is missing or malformed.
          </p>
          <a
            href="/forgot-password"
            className="text-sm text-foreground underline underline-offset-4 hover:no-underline"
          >
            Request a new reset link
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl mb-1">Set new password</h1>
          <p className="text-sm text-muted-foreground">
            Choose a strong password for your account.
          </p>
        </div>
        <ResetPasswordForm token={token} />
      </div>
    </main>
  );
}