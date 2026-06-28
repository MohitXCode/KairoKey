import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listUserApiKeys, createApiKey } from "@/lib/api-keys";

/** GET /api/user/keys — list active keys */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keys = await listUserApiKeys(user.id);
  return NextResponse.json({ keys });
}

/** POST /api/user/keys — create a new key */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const name = (body.name as string | undefined) ?? "My Key";

  const result = await createApiKey(user.id, name);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    plainKey: result.plainKey,
    record: result.record,
  });
}