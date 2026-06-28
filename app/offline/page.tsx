import type { Metadata } from "next";
import { Keyboard, WifiOff } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Offline | KairoKey",
  description: "You are currently offline.",
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center px-6 gap-8">
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded border border-border flex items-center justify-center bg-primary">
          <Keyboard size={16} className="text-primary-foreground" />
        </div>
        <span className="font-display text-xl tracking-tight">KairoKey</span>
      </div>

      {/* Icon */}
      <div className="w-16 h-16 rounded-full border border-border bg-card flex items-center justify-center text-muted-foreground">
        <WifiOff size={28} />
      </div>

      <div>
        <h1 className="text-2xl font-bold mb-2">You&apos;re offline</h1>
        <p className="text-muted-foreground text-sm max-w-xs">
          KairoKey needs a connection to generate passages and save sessions.
          Reconnect and come back to keep practicing.
        </p>
      </div>

      <Link
        href="/test"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border bg-card text-sm font-medium hover:bg-accent transition-colors"
      >
        Try again
      </Link>
    </div>
  );
}
