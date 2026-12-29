import { unstable_cache } from "next/cache";
import { after } from "next/server";
import sharp from "sharp";
import { isValidDateKey } from "@/lib/date";
import type { NewsBrief, NewsDay, NewsItem } from "@/types/news";
import { parseNewsBrief, parseNewsDays } from "./news-format";
import { findPreviewImage, isPublicPage } from "./news-preview";

/** The `news` branch of the repository holds one JSON file per morning. */
const NEWS_SOURCE = (process.env.TASKFLOW_NEWS_URL ?? "https://raw.githubusercontent.com/Micosz/taskflow/news").replace(/\/+$/, "");
const PAGE_LIMIT = 512 * 1024;
const PICTURE_LIMIT = 12 * 1024 * 1024;
/** Twice the widest place on the page: the top story, and the stories in a letter. */
const LEAD_WIDTH = 1080;
const STORY_WIDTH = 416;

/**
 * Short, and never served stale: with few readers the first visit of the morning is often the first
 * in hours, and stale-while-revalidate would answer it with yesterday's news.
 */
export const NEWS_CACHE_CONTROL = "public, s-maxage=60";

/** Null means the file is not there, which is normal on a morning without news. */
async function readSource(path: string): Promise<unknown> {
  const response = await fetch(`${NEWS_SOURCE}/${path}`, { cache: "no-store", signal: AbortSignal.timeout(8_000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`News source answered ${response.status}`);
  return response.json();
}

async function readHead(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let html = "";
  let size = 0;
  while (size < PAGE_LIMIT) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    html += decoder.decode(value, { stream: true });
    if (html.includes("</head>")) break;
  }
  void reader.cancel().catch(() => {});
  return html;
}

/** A page that refuses is remembered for a day; a timeout throws, so it is tried again. */
const readPreviewImage = unstable_cache(async (pageUrl: string): Promise<string | null> => {
  const response = await fetch(pageUrl, {
    cache: "no-store",
    headers: { accept: "text/html", "user-agent": "Mozilla/5.0 (compatible; TaskFlow link preview)" },
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok || !isPublicPage(response.url)) {
    void response.body?.cancel().catch(() => {});
    return null;
  }
  return findPreviewImage(await readHead(response), response.url);
}, ["news-preview-image"], { revalidate: 86_400 });

/** Base64, because the cache keeps text. Null when the site refuses or sends something else than a photo. */
const readSmallPicture = unstable_cache(async (imageUrl: string, width: number): Promise<string | null> => {
  const response = await fetch(imageUrl, {
    cache: "no-store",
    headers: { accept: "image/webp,image/*", "user-agent": "Mozilla/5.0 (compatible; TaskFlow link preview)" },
    signal: AbortSignal.timeout(8_000),
  });
  const type = response.headers.get("content-type") ?? "";
  const usable = response.ok && isPublicPage(response.url) && type.startsWith("image/") && !type.includes("svg");
  if (!usable || !response.body) {
    void response.body?.cancel().catch(() => {});
    return null;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > PICTURE_LIMIT) return null;
    chunks.push(chunk);
  }
  try {
    const small = await sharp(Buffer.concat(chunks)).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
    return small.toString("base64");
  } catch {
    return null;
  }
}, ["news-small-picture"], { revalidate: 2_592_000 });

async function findPicture(item: NewsItem): Promise<string | null> {
  return item.image ?? (isPublicPage(item.url) ? readPreviewImage(item.url) : null);
}

async function shrink(image: string, lead: boolean): Promise<string | null> {
  return isPublicPage(image) ? readSmallPicture(image, lead ? LEAD_WIDTH : STORY_WIDTH).catch(() => null) : null;
}

/** Finds every picture of the morning, then shrinks them one by one so the reader's own requests go first. */
async function preparePictures({ lead, items }: NewsBrief) {
  const found = [lead, ...items].map((item) => findPicture(item).catch(() => null));
  for (const [index, picture] of found.entries()) {
    const image = await picture;
    if (image) await shrink(image, index === 0);
  }
}

async function getNewsDays(): Promise<NewsDay[]> {
  return parseNewsDays(await readSource("index.json"));
}

export async function getNewsBrief(date: string): Promise<NewsBrief | null> {
  return isValidDateKey(date) ? parseNewsBrief(await readSource(`days/${date}.json`)) : null;
}

/** Only for a story in that morning's file, so the address cannot be used to fetch anything else. */
export async function getNewsPicture(date: string, storyUrl: string, lead: boolean): Promise<{ webp: Buffer<ArrayBuffer> } | { source: string } | null> {
  const brief = await getNewsBrief(date);
  const item = brief && [brief.lead, ...brief.items].find(({ url }) => url === storyUrl);
  const image = item && await findPicture(item);
  if (!image) return null;
  const small = await shrink(image, lead);
  return small ? { webp: Buffer.from(small, "base64") } : { source: image };
}

/** The list with its newest morning, so the page needs one trip. */
export async function getLatestNews(): Promise<{ days: NewsDay[]; latest: NewsBrief | null }> {
  const days = await getNewsDays();
  // The page asks for the morning by itself when it is missing here.
  const latest = days.length ? await getNewsBrief(days[0].date).catch(() => null) : null;
  if (latest) after(() => preparePictures(latest));
  return { days, latest };
}
