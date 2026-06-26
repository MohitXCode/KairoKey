import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookieStore = await cookies();
  const adminSession = cookieStore.get("admin_session")?.value;
  if (!adminSession || adminSession !== process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: userId } = await params;
  if (!userId) {
    return NextResponse.json({ error: "User ID required" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: targetUser, error: lookupErr } =
    await admin.auth.admin.getUserById(userId);

  if (lookupErr || !targetUser?.user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (targetUser.user.email === process.env.ADMIN_EMAIL) {
    return NextResponse.json(
      { error: "Cannot delete the admin account" },
      { status: 403 }
    );
  }

  const { error } = await admin.auth.admin.deleteUser(userId);

  if (error) {
    console.error("[admin/users/delete] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete user", detail: error.message },
      { status: 500 }
    );
  }

  console.log("[admin] Permanently deleted user:", userId, targetUser.user.email);

  return NextResponse.json({
    success: true,
    message: `User ${targetUser.user.email} permanently deleted`,
  });
}