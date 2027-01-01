import { createClient } from "@supabase/supabase-js";
import {
  formatProtheonCalendarEvents,
  validateProtheonDateRange,
  type ProtheonCalendarRow,
} from "@/lib/protheon-calendar";
import type { Database } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

function readBearerToken(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  return token.length >= 16 && token.length <= 256 ? token : null;
}

export async function GET(request: Request) {
  const token = readBearerToken(request);
  if (!token) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const url = new URL(request.url);
  const range = validateProtheonDateRange(
    url.searchParams.get("start"),
    url.searchParams.get("end"),
  );
  if (!range.ok) {
    return Response.json({ error: "invalid_range", message: range.error }, { status: 400, headers: NO_STORE });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !publishableKey) {
    return Response.json({ error: "not_configured" }, { status: 503, headers: NO_STORE });
  }

  const supabase = createClient<Database>(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("read_calendar_by_token", {
    p_token: token,
    p_start: range.start,
    p_end: range.end,
  });

  if (error) {
    if (error.message?.includes("invalid_token") || error.code === "P0001") {
      return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
    }
    if (error.message?.includes("invalid_range") || error.code === "P0002") {
      return Response.json({ error: "invalid_range" }, { status: 400, headers: NO_STORE });
    }
    return Response.json({ error: "unavailable" }, { status: 502, headers: NO_STORE });
  }

  const rows = (Array.isArray(data) ? data : []) as ProtheonCalendarRow[];
  return Response.json(formatProtheonCalendarEvents(rows), { status: 200, headers: NO_STORE });
}
