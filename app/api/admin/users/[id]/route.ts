import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/session";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * DELETE /api/admin/users/[id]
 *
 * Permanently and completely removes a user:
 *
 * 1. Explicit DB wipe in FK order:
 *    monthly_stats -> typing_sessions -> profiles
 * 2. auth.users hard delete (also frees the email for re-signup)
 *
 * Protected: requires valid kk_admin_session cookie (AES-256-GCM encrypted).
 * Guard: cannot delete the admin account itself.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Verify admin session using the shared session lib
  const session = await getAdminSession();
  if (!session || !session.totpVerified) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: userId } = await params;
  if (!userId) {
    return NextResponse.json({ error: "User ID required" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Verify user exists
  const { data: targetUser, error: lookupErr } =
    await admin.auth.admin.getUserById(userId);

  if (lookupErr || !targetUser?.user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Guard: never delete the admin account
  if (targetUser.user.email === process.env.ADMIN_EMAIL) {
    return NextResponse.json(
      { error: "Cannot delete the admin account" },
      { status: 403 }
    );
  }

  const email = targetUser.user.email;

  // Step 1: Explicit data wipe — guarantees full storage reclaim
  // Delete in dependency order (children before parents)
  const tables = ["monthly_stats", "typing_sessions", "profiles"] as const;
  for (const table of tables) {
    const { error: delErr } = await (admin as any)
      .from(table)
      .delete()
      .eq("user_id", userId);
    if (delErr) {
      console.warn(`[admin/delete] Could not wipe ${table} for ${userId}:`, delErr.message);
    }
  }

  // Step 2: Delete from auth.users
  // Frees the email so the user CAN sign up again with the same email.
  const { error: authErr } = await admin.auth.admin.deleteUser(userId);

  if (authErr) {
    console.error("[admin/users/delete] auth.deleteUser error:", authErr);
    return NextResponse.json(
      { error: "Failed to delete auth account", detail: authErr.message },
      { status: 500 }
    );
  }

  console.log(`[admin] User permanently deleted: ${userId} <${email}>`);

  return NextResponse.json({
    success: true,
    message: `User ${email} permanently deleted. Email is now free for re-signup.`,
  });
}