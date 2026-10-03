import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GUEST_PROFILE } from "@/lib/auth/guest-mode";
import { SettingsClient } from "@/components/settings/settings-client";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";

export const metadata: Metadata = {
  title: "Settings & Data Rights",
  description: "Manage your KairoKey account, persona, and data rights — export or delete your data.",
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        <SettingsClient
          profile={profile ?? GUEST_PROFILE}
          userEmail={user.email ?? "guest@kairokey.dev"}
        />
      </main>
      <Footer />
    </>
  );
}
