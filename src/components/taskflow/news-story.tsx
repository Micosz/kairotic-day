"use client";

import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { interpolate, type Locale, type TranslationMessages } from "@/i18n";
import { formatCompactDate } from "@/lib/date";
import type { NewsItem } from "@/types/news";
import { categoryIcons } from "./news-envelope";

interface NewsStoryProps {
  item: NewsItem;
  lead?: boolean;
  /** The picture is still being looked up, so its place stays empty. */
  picturePending?: boolean;
  converted: boolean;
  todayKey: string;
  locale: Locale;
  messages: TranslationMessages;
  onConvert: (item: NewsItem) => void;
}

/** The source's own preview picture, or a drawn stand-in when it has none or refuses to load. */
function NewsPicture({ item, pending, credit }: { item: NewsItem; pending: boolean; credit?: string }) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const Icon = categoryIcons[item.category];
  const image = item.image !== failedImage ? item.image : null;
  const picture = (
    <div className="news-picture" data-category={item.category}>
      {image
        // Loaded straight from the source, so pictures never spend the site's own image quota.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={image} alt="" loading={credit ? "eager" : "lazy"} fetchPriority={credit ? "high" : undefined} decoding="async" referrerPolicy="no-referrer" onError={() => setFailedImage(image)} />
        : !pending && <Icon aria-hidden="true" strokeWidth={1.4} />}
    </div>
  );
  return credit ? <figure>{picture}{(image || pending) && <figcaption>{credit}</figcaption>}</figure> : picture;
}

export function NewsStory({ item, lead = false, picturePending = false, converted, todayKey, locale, messages, onConvert }: NewsStoryProps) {
  const copy = messages.todayPage;
  const Title = lead ? "h2" : "h4";
  const deadline = item.task?.dueDate && item.task.dueDate >= todayKey ? item.task.dueDate : null;
  return (
    <article className={lead ? "news-lead" : "news-brief"}>
      <NewsPicture item={item} pending={picturePending && !item.image} credit={lead ? interpolate(copy.imageCredit, { source: item.source }) : undefined} />
      <div className="news-story__text">
        <Title className="news-story__title">{item.title}</Title>
        {item.summary && <p className="news-story__summary">{item.summary}</p>}
      </div>
      <div className="news-story__actions">
        <span>
          {deadline && <em className="news-deadline">{interpolate(copy.due, { date: formatCompactDate(deadline, locale) })}</em>}
          <a className="news-source" href={item.url} target="_blank" rel="noopener noreferrer">
            <span>{item.source}</span><ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> ({copy.opensNewTab})</span>
          </a>
        </span>
        <button type="button" className="news-convert" disabled={converted}
          aria-label={interpolate(converted ? copy.convertedLabel : copy.convertLabel, { title: item.title })} onClick={() => onConvert(item)}>
          {converted && <Check size={15} aria-hidden="true" />}
          {converted ? copy.converted : copy.convert}
        </button>
      </div>
    </article>
  );
}
