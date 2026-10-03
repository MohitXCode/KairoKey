import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/supabase/types";

import { IS_AUTH_DISABLED, GUEST_USER } from "@/lib/auth/guest-mode";

/**
 * Creates a Supabase client for Server Components, API Routes, and Server Actions.
 * Uses httpOnly cookies via @supabase/ssr — never localStorage.
 */
export async function createClient() {
  const cookieStore = await cookies();

  const client = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, {
                ...options,
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
              });
            });
          } catch {
            // Server Components cannot set cookies — middleware handles refresh
          }
        },
      },
    }
  );

  if (IS_AUTH_DISABLED) {
    const originalGetUser = client.auth.getUser.bind(client.auth);
    client.auth.getUser = async (jwt?: string) => {
      try {
        const res = await originalGetUser(jwt);
        if (res.data?.user) return res;
      } catch {
        // Fall back to guest user
      }
      return { data: { user: GUEST_USER }, error: null } as any;
    };
  }

  return client;
}

/**
 * Creates a Supabase admin client using the service role key.
 * Server-side ONLY — this key must NEVER be exposed to the client.
 * Used only for admin operations (e.g., deleting auth users).
 */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    {
      cookies: {
        getAll: () => [],
        setAll: () => {},
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
