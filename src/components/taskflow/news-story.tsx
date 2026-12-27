"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Landmark, Laptop, Plus, TrendingUp, Trophy } from "lucide-react";
import { interpolate, type Locale, type TranslationMessages } from "@/i18n";
import { formatCompactDate } from "@/lib/date";
import type { NewsCategory, NewsItem } from "@/types/news";

const categoryIcons = { market: TrendingUp, tech: Laptop, politics: Landmark, event: Trophy } satisfies Record<NewsCategory, unknown>;

interface NewsStoryProps {
  item: NewsItem;
  lead?: boolean;
  converted: boolean;
  todayKey: string;
  locale: Locale;
  messages: TranslationMessages;
  onConvert: (item: NewsItem) => void;
}

/** The source's own preview picture, or a drawn stand-in when it has none or refuses to load. */
function NewsPicture({ item, credit }: { item: NewsItem; credit?: string }) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const Icon = categoryIcons[item.category];
  const image = item.image !== failedImage ? item.image : null;
  const picture = (
    <div className="news-picture" data-category={item.category}>
      {image
        // Loaded straight from the source, so pictures never spend the site's own image quota.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailedImage(image)} />
        : <Icon aria-hidden="true" strokeWidth={1.4} />}
    </div>
  );
  return credit ? <figure>{picture}{image && <figcaption>{credit}</figcaption>}</figure> : picture;
}

export function NewsStory({ item, lead = false, converted, todayKey, locale, messages, onConvert }: NewsStoryProps) {
  const copy = messages.todayPage;
  const Title = lead ? "h2" : "h3";
  const deadline = item.task?.dueDate && item.task.dueDate >= todayKey ? item.task.dueDate : null;
  return (
    <article className={lead ? "news-lead" : "news-brief"}>
      {lead && <NewsPicture item={item} credit={interpolate(copy.imageCredit, { source: item.source })} />}
      <div className="news-story__body">
        <div className="news-story__meta">
          <span className="news-tag" data-category={item.category}>{copy[item.category]}</span>
          <a className="news-source" href={item.url} target="_blank" rel="noopener noreferrer">
            <span>{item.source}</span><ArrowUpRight size={14} aria-hidden="true" /><span className="sr-only"> ({copy.opensNewTab})</span>
          </a>
        </div>
        <div className="news-story__main">
          <div>
            <Title className="news-story__title">{item.title}</Title>
            {item.summary && <p className="news-story__summary">{item.summary}</p>}
          </div>
          {!lead && <NewsPicture item={item} />}
        </div>
        <div className="news-story__actions">
          <span>{deadline && interpolate(copy.due, { date: formatCompactDate(deadline, locale) })}</span>
          <button type="button" className="news-convert" data-suggested={deadline ? true : undefined} disabled={converted}
            aria-label={interpolate(converted ? copy.convertedLabel : copy.convertLabel, { title: item.title })} onClick={() => onConvert(item)}>
            {converted ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
            {converted ? copy.converted : copy.convert}
          </button>
        </div>
      </div>
    </article>
  );
}
