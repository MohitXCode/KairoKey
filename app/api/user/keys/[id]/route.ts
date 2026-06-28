import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { revokeApiKey } from "@/lib/api-keys";

/** DELETE /api/user/keys/[id] — revoke a key */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const ok = await revokeApiKey(user.id, id);

  if (!ok) return NextResponse.json({ error: "Failed to revoke key" }, { status: 500 });
  return NextResponse.json({ success: true });
}