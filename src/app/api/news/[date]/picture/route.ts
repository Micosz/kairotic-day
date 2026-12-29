import type { NextRequest } from "next/server";
import { getNewsPicture } from "@/features/news/news-server";

export const dynamic = "force-dynamic";

/** Kept for a minute, so a site that does not answer is not waited for twice in a row. */
const RETRY_SOON = { "cache-control": "public, max-age=60, s-maxage=60" };

/** The picture of one story in that morning's file, small enough for its place on the page. */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/news/[date]/picture">) {
  const query = request.nextUrl.searchParams;
  try {
    const picture = await getNewsPicture((await params).date, query.get("story") ?? "", query.has("lead"));
    if (!picture) return new Response(null, { status: 404, headers: RETRY_SOON });
    // A site that turns the server away may still answer the reader.
    if ("source" in picture) {
      return new Response(null, { status: 302, headers: { ...RETRY_SOON, location: picture.source } });
    }
    return new Response(picture.webp, {
      headers: { "content-type": "image/webp", "cache-control": "public, max-age=604800, s-maxage=2592000, immutable" },
    });
  } catch {
    // Not 502, which browsers never keep.
    return new Response(null, { status: 404, headers: RETRY_SOON });
  }
}
