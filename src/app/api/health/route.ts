import { getSupabase, getSupabaseConfig } from "@/lib/supabase";
import type { DatabaseHealth } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const tables = ["faqs", "tickets"] as const;

function respond(result: DatabaseHealth) {
  return Response.json(result, {
    status: result.connected ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  const config = getSupabaseConfig();
  if ("reason" in config) return respond({ connected: false, reason: config.reason });

  try {
    const db = getSupabase(config)!;
    const signal = AbortSignal.timeout(5000);
    const results = await Promise.all(
      tables.map(async (table) => ({
        table,
        ...await db.from(table).select("id").limit(1).abortSignal(signal),
      })),
    );
    for (const { table, error, status } of results) {
      if (!error) continue;
      const message = error.message?.replaceAll(config.key, "[redacted]");
      let reason = `public.${table}: ${message || error.code || "Supabase query failed"}`;
      if (error.code === "PGRST205" || error.code === "42P01") {
        reason = `Missing table public.${table} or table absent from the PostgREST schema cache`;
      } else if (status === 401) {
        reason = `Supabase authentication failed: ${message || "check the project API key"}`;
      } else if (signal.aborted) {
        reason = `Supabase query timed out for public.${table}`;
      }
      return respond({ connected: false, reason });
    }

    return respond({ connected: true });
  } catch (error) {
    const reason = error instanceof Error ? error.message.replaceAll(config.key, "[redacted]") : "Supabase connection failed";
    return respond({ connected: false, reason });
  }
}
