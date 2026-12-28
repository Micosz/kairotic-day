import { getLatestNews, NEWS_CACHE_CONTROL } from "@/features/news/news-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getLatestNews(), {
      headers: { "cache-control": NEWS_CACHE_CONTROL },
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
}
