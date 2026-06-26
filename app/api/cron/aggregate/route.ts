import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/cron/aggregate
 *
 * Protected monthly cron endpoint — calls the aggregate_old_sessions()
 * Postgres function which:
 *   1. Collapses sessions older than 90 days into monthly_stats rows
 *   2. Deletes the individual old sessions (analytics preserved)
 *
 * Called by cron-job.org once a month with:
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Set up at https://cron-job.org:
 *   URL:     https://yourdomain.com/api/cron/aggregate
 *   Method:  POST
 *   Header:  Authorization: Bearer kk-cron-agg-2026-secure-token!!
 *   Schedule: 0 2 1 * * (1st of every month, 2 AM UTC)
 */
export async function POST(request: Request) {
  // Verify the cron secret
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const admin = createAdminClient();

    // Call the Postgres function we created in the SQL editor
    const { error } = await (admin as any).rpc("aggregate_old_sessions");

    if (error) {
      console.error("[cron/aggregate] DB error:", error);
      return NextResponse.json(
        { error: "Aggregation failed", detail: error.message },
        { status: 500 }
      );
    }

    console.log("[cron/aggregate] Monthly aggregation completed successfully");
    return NextResponse.json({
      success: true,
      message: "Sessions older than 90 days aggregated into monthly_stats",
      ran_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[cron/aggregate] Unexpected error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
