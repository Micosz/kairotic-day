import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { isValidDateKey } from "@/lib/date";
import type { NewsBrief, NewsDay, NewsItem } from "@/types/news";
import { parseNewsBrief, parseNewsDays } from "./news-format";
import { findPreviewImage, isPublicPage } from "./news-preview";

/** The `news` branch of the repository holds one JSON file per morning. */
const NEWS_SOURCE = (process.env.TASKFLOW_NEWS_URL ?? "https://raw.githubusercontent.com/Micosz/taskflow/news").replace(/\/+$/, "");
const PAGE_LIMIT = 512 * 1024;
/** Long enough to read remembered pictures, too short to notice when a news site has to be asked. */
const PICTURE_WAIT_MS = 200;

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

async function getNewsDays(): Promise<NewsDay[]> {
  return parseNewsDays(await readSource("index.json"));
}

async function withPictures(brief: NewsBrief): Promise<NewsBrief> {
  const [lead, ...items] = await Promise.all([brief.lead, ...brief.items].map(async (item): Promise<NewsItem> => ({
    ...item,
    image: item.image ?? (isPublicPage(item.url) ? await readPreviewImage(item.url).catch(() => null) : null),
  })));
  return { ...brief, lead, items };
}

async function readBrief(date: string): Promise<NewsBrief | null> {
  return parseNewsBrief(await readSource(`days/${date}.json`));
}

export async function getNewsBrief(date: string): Promise<NewsBrief | null> {
  if (!isValidDateKey(date)) return null;
  const brief = await readBrief(date);
  return brief && withPictures(brief);
}

/** The list with its newest morning, so the page needs one trip. Slow pictures never hold up the words. */
export async function getLatestNews(): Promise<{ days: NewsDay[]; latest: NewsBrief | null }> {
  const days = await getNewsDays();
  // The page asks for the morning by itself when it is missing here.
  const brief = days.length ? await readBrief(days[0].date).catch(() => null) : null;
  if (!brief) return { days, latest: null };
  const complete = withPictures(brief);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const words = new Promise<NewsBrief>((resolve) => {
    timer = setTimeout(() => {
      // Keep looking after the answer has left, so the pictures are ready when the page asks.
      after(() => complete);
      resolve({ ...brief, picturesPending: true });
    }, PICTURE_WAIT_MS);
  });
  const latest = await Promise.race([complete, words]);
  clearTimeout(timer);
  return { days, latest };
}
