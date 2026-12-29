import { isValidDateKey } from "@/lib/date";
import { normalizeTaskEventType } from "@/types/task";
import { NEWS_CATEGORIES, type NewsBrief, type NewsCategory, type NewsDay, type NewsItem, type NewsTaskHint } from "@/types/news";

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function webUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function dateKey(value: unknown): string | null {
  return typeof value === "string" && isValidDateKey(value) ? value : null;
}

function parseTask(value: unknown): NewsTaskHint | null {
  if (!isObject(value)) return null;
  const title = text(value.title, 160);
  if (!title) return null;
  return { title, dueDate: dateKey(value.dueDate), eventType: normalizeTaskEventType(value.eventType) };
}

function parseItem(value: unknown): NewsItem | null {
  if (!isObject(value)) return null;
  const title = text(value.title, 200);
  const url = webUrl(value.url);
  if (!title || !url || !NEWS_CATEGORIES.some((category) => category === value.category)) return null;
  return {
    category: value.category as NewsCategory,
    title,
    url,
    summary: text(value.summary, 600),
    source: text(value.source, 60) || new URL(url).hostname.replace(/^www\./, ""),
    image: webUrl(value.image),
    task: parseTask(value.task),
  };
}

/** Drops a malformed story instead of losing the whole morning; null when nothing is readable. */
export function parseNewsBrief(value: unknown): NewsBrief | null {
  if (!isObject(value)) return null;
  const date = dateKey(value.date);
  if (!date) return null;
  const stories = [value.lead, ...(Array.isArray(value.items) ? value.items : [])]
    .map(parseItem)
    .filter((item) => item !== null);
  const unique = stories.filter((item, index) => stories.findIndex((other) => other.url === item.url) === index);
  const [lead, ...items] = unique;
  return lead ? { date, lead, items, watch: text(value.watch, 300) } : null;
}

/** Where the page gets a story's picture. The server answers 404 when the source has none. */
export function newsPictureUrl(date: string, item: NewsItem, lead = false): string {
  return `/api/news/${date}/picture?${lead ? "lead&" : ""}story=${encodeURIComponent(item.url)}`;
}

/** The newest morning that comes along with the list. */
export function parseLatestNews(value: unknown): NewsBrief | null {
  return isObject(value) ? parseNewsBrief(value.latest) : null;
}

/** Newest day first. */
export function parseNewsDays(value: unknown): NewsDay[] {
  if (!isObject(value) || !Array.isArray(value.days)) return [];
  const days = new Map<string, number>();
  for (const day of value.days) {
    if (!isObject(day)) continue;
    const date = dateKey(day.date);
    if (date && typeof day.count === "number" && day.count > 0) days.set(date, Math.floor(day.count));
  }
  return [...days].map(([date, count]) => ({ date, count })).sort((a, b) => b.date.localeCompare(a.date));
}
