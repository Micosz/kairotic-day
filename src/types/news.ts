import type { TaskEventType } from "@/types/task";

export const NEWS_CATEGORIES = ["market", "tech", "politics", "event"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

/** Written by the news run when a story has something to act on, such as a closing date. */
export interface NewsTaskHint {
  title: string;
  dueDate: string | null;
  eventType: TaskEventType;
}

export interface NewsItem {
  category: NewsCategory;
  title: string;
  summary: string;
  source: string;
  url: string;
  /** Preview picture published by the source, found by the server. */
  image: string | null;
  task: NewsTaskHint | null;
}

export interface NewsBrief {
  /** Calendar date in Bangkok, serialized as YYYY-MM-DD. */
  date: string;
  lead: NewsItem;
  items: NewsItem[];
  /** One line about what to watch next. */
  watch: string;
  /** The words came first; the pictures are still being looked up. */
  picturesPending?: boolean;
}

export interface NewsDay {
  date: string;
  count: number;
}
