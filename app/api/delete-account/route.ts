import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

/**
 * Delete Account — requires password re-confirmation.
 * Deletes all user data AND the Supabase Auth user.
 * ON DELETE CASCADE handles child table cleanup automatically.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password required" }, { status: 400 });
  }

  // Re-authenticate to confirm identity before deletion
  const { error: reAuthError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.password,
  });

  if (reAuthError) {
    return NextResponse.json(
      { error: "Incorrect password. Account not deleted." },
      { status: 403 }
    );
  }

  // Use admin client to delete the auth user (cascades to all tables via FK)
  const adminClient = createAdminClient();
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);

  if (deleteError) {
    return NextResponse.json(
      { error: "Failed to delete account. Please contact support." },
      { status: 500 }
    );
  }

  // Sign out the current session
  await supabase.auth.signOut();

  return NextResponse.json({ success: true });
}
