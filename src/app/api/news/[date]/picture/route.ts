import type { NextRequest } from "next/server";
import { getNewsPicture, NEWS_CACHE_CONTROL } from "@/features/news/news-server";

export const dynamic = "force-dynamic";

/** The picture of one story in that morning's file, small enough for its place on the page. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/news/[date]/picture">) {
  const query = request.nextUrl.searchParams;
  try {
    const picture = await getNewsPicture((await params).date, query.get("story") ?? "", query.has("lead"));
    if (!picture) return new Response(null, { status: 404, headers: { "cache-control": NEWS_CACHE_CONTROL } });
    // A site that turns the server away may still answer the reader.
    if ("source" in picture) {
      return new Response(null, { status: 302, headers: { location: picture.source, "cache-control": NEWS_CACHE_CONTROL } });
    }
    return new Response(picture.webp, {
      headers: { "content-type": "image/webp", "cache-control": "public, max-age=604800, s-maxage=2592000, immutable" },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
