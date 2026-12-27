import { getNewsDays } from "@/features/news/news-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ days: await getNewsDays() }, {
      headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
}
