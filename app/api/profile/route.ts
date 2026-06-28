import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

/**
 * PATCH /api/profile
 * Updates the authenticated user's profile (display_name, persona, theme).
 * Uses the server Supabase client which can read httpOnly session cookies.
 */
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json() as {
    displayName?: string;
    persona?: string;
    theme?: string;
  };

  const { error } = await supabase.from("profiles").upsert({
    user_id:      user.id,
    display_name: body.displayName?.trim() ?? "",
    persona:      body.persona ?? "coder",
    ...(body.theme ? { theme: body.theme } : {}),
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

