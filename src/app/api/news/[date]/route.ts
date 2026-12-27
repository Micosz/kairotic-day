import { getNewsBrief } from "@/features/news/news-server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: RouteContext<"/api/news/[date]">) {
  try {
    const brief = await getNewsBrief((await params).date);
    if (!brief) return Response.json({ error: "not_found" }, { status: 404 });
    return Response.json(brief, {
      headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
}
