"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { Check, Settings2 } from "lucide-react";
import { formatDate, formatNumber, interpolate, type Locale, type TranslationMessages } from "@/i18n";
import { courseTabLabel } from "@/features/courses/course-stationery";
import { newsPictureUrl } from "@/features/news/news-format";
import { linkedNewsUrls } from "@/features/news/news-task";
import { useNews } from "@/features/news/use-news";
import { sortTasks } from "@/features/tasks/task-selectors";
import { addDaysToKey, formatClockTime, formatCompactDate, fromDateKey, toDateKey } from "@/lib/date";
import { NEWS_CATEGORIES, type NewsCategory, type NewsItem } from "@/types/news";
import type { Task } from "@/types/task";
import { Brand } from "./brand";
import { LanguageSwitcher } from "./language-switcher";
import { LoadingSkeleton } from "./loading-skeleton";
import { NewsEnvelope, NewsLetter } from "./news-envelope";
import { NewsMore } from "./news-more";
import { NewsStory } from "./news-story";
import { TodaySky } from "./today-sky";

const SOON_DAYS = 7;
const TASK_LIMIT = 6;
const LOOK_BACK_DAYS = 3;
/** About what shows in a letter before scrolling. */
const EARLY_PICTURES = 3;

interface TodayPanelProps {
  tasks: readonly Task[];
  tasksStatus: "loading" | "ready" | "error";
  now: Date;
  locale: Locale;
  messages: TranslationMessages;
  busyTaskId: string | null;
  /** The shared quick entry form, so one sentence works the same on every page. */
  quickEntry: ReactNode;
  onConvert: (item: NewsItem) => void;
  onOpen: (task: Task) => void;
  onToggle: (task: Task) => void;
  onAllTasks: () => void;
  onRetryTasks: () => void;
  onLocaleChange: (locale: Locale) => void;
  onSettings: () => void;
}

function LoadingNews({ label }: { label: string }) {
  return <div className="today-loading" role="status"><span className="sr-only">{label}</span><i /><i /><i /><i /></div>;
}

/** The page before the scripts have run. It is part of the HTML, so the sky is the first thing painted. */
export function TodayPlaceholder({ messages }: { messages: TranslationMessages }) {
  return (
    <div className="today-page">
      <TodaySky hour={8} ready={false} paused />
      <div className="safe-top h-[2.875rem] lg:hidden" />
      <div className="today-grid">
        <div className="today-news"><div className="today-news__header" /><LoadingNews label={messages.todayPage.loading} /></div>
      </div>
    </div>
  );
}

export function TodayPanel({
  tasks, tasksStatus, now, locale, messages, busyTaskId, quickEntry,
  onConvert, onOpen, onToggle, onAllTasks, onRetryTasks, onLocaleChange, onSettings,
}: TodayPanelProps) {
  const copy = messages.todayPage;
  const todayKey = toDateKey(now);
  const news = useNews(todayKey);
  const [opened, setOpened] = useState<{ category: NewsCategory; origin: HTMLElement } | null>(null);
  const savedUrls = useMemo(() => linkedNewsUrls(tasks), [tasks]);
  const soon = useMemo(() => {
    const lastDay = addDaysToKey(todayKey, SOON_DAYS);
    return sortTasks(tasks.filter((task) => !task.completed && task.dueDate <= lastDay));
  }, [tasks, todayKey]);

  const brief = news.mornings.at(0);
  const envelopes = useMemo(() => {
    const seen = new Set<string>();
    // The newest top story has its own place on the page. Older ones go into their envelope.
    const mornings = news.mornings.map(({ date, lead, items }, index) => ({
      date,
      items: (index === 0 ? items : [lead, ...items]).filter((item) => item.url !== news.mornings[0].lead.url && !seen.has(item.url) && seen.add(item.url)),
    }));
    return NEWS_CATEGORIES.flatMap((category) => {
      const letters = mornings.map(({ date, items }) => ({ date, items: items.filter((item) => item.category === category) })).filter(({ items }) => items.length);
      return letters.length ? { category, letters, name: copy[category], count: interpolate(copy.stories, { count: formatNumber(letters[0].items.length, locale) }), headline: letters[0].items[0].title } : [];
    });
  }, [copy, locale, news.mornings]);
  const letter = opened && envelopes.find((envelope) => envelope.category === opened.category);

  // The first pictures of each letter are fetched while it is still in its envelope.
  useEffect(() => {
    for (const { letters: [{ date, items }] } of envelopes) {
      for (const item of items.slice(0, EARLY_PICTURES)) preload(newsPictureUrl(date, item), { as: "image", fetchPriority: "low" });
    }
  }, [envelopes]);

  // A topic that is quiet this morning still gets an envelope, from the mornings just before.
  const { older, loadOlder } = news;
  const lookBack = older === "more" && envelopes.length < NEWS_CATEGORIES.length && news.mornings.length < LOOK_BACK_DAYS;
  useEffect(() => { if (lookBack) loadOlder(); }, [loadOlder, lookBack]);

  const storyProps = { todayKey, locale, messages, onConvert };

  function dayLabel(date: string) {
    if (date === todayKey) return copy.today;
    if (date === addDaysToKey(todayKey, -1)) return copy.yesterday;
    return formatDate(fromDateKey(date), locale, { weekday: "long", day: "numeric", month: "short" });
  }

  function dueLabel(task: Task) {
    const day = task.dueDate < todayKey ? `${copy.overdue} ${formatCompactDate(task.dueDate, locale)}`
      : task.dueDate === todayKey ? copy.dueToday
        : task.dueDate === addDaysToKey(todayKey, 1) ? copy.dueTomorrow
          : formatCompactDate(task.dueDate, locale);
    return task.dueTime ? `${day} ${formatClockTime(task.dueTime, locale)}` : day;
  }

  return (
    <div className="today-page">
      <TodaySky hour={now.getHours()} ready={brief !== undefined} paused={opened !== null} />
      <div className="safe-top flex items-center justify-between gap-3 lg:hidden">
        <Brand messages={messages} compact />
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact messages={messages} locale={locale} onLocaleChange={onLocaleChange} />
          <button type="button" onClick={onSettings} aria-label={messages.navigation.settings} className="editorial-icon-button">
            <Settings2 aria-hidden="true" size={18} strokeWidth={1.45} />
          </button>
        </div>
      </div>

      {/* Without news to read, a phone shows the tasks first. */}
      <div className="today-grid" data-tasks-first={(news.status === "ready" && !brief) || undefined}>
        <section className="today-news" aria-labelledby="today-news-heading">
          <header className="today-news__header">
            <div>
              <time dateTime={brief?.date ?? todayKey}>{formatDate(fromDateKey(brief?.date ?? todayKey), locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</time>
              <h1 id="today-news-heading"><span>{!brief || brief.date === todayKey ? copy.newsToday : copy.newsLatest}</span></h1>
            </div>
            {brief && <a className="today-jump" href="#today-tasks">
              {soon.length ? interpolate(copy.dueSoon, { count: formatNumber(soon.length, locale) }) : copy.skipToTasks}
            </a>}
          </header>

          {news.status === "loading" && <LoadingNews label={copy.loading} />}
          {news.status === "error" && <div className="today-state" role="alert">
            <h2>{copy.errorTitle}</h2><p>{copy.errorDescription}</p>
            <button type="button" className="today-button" onClick={news.retry}>{messages.common.retry}</button>
          </div>}
          {news.status === "ready" && !brief && <div className="today-state">
            <h2>{copy.neverTitle}</h2><p>{copy.neverDescription}</p>
          </div>}

          {brief && <>
            <NewsStory key={brief.lead.url} {...storyProps} lead date={brief.date} item={brief.lead} converted={savedUrls.has(brief.lead.url)} />
            {envelopes.length > 0 && <div className="today-mail" role="group" aria-label={copy.filter}>
              {envelopes.map(({ category, name, count, headline }) => (
                <NewsEnvelope key={category} {...{ category, name, count, headline }} label={interpolate(copy.openEnvelope, { topic: name, count, headline })}
                  onOpen={(origin) => setOpened({ category, origin })} />
              ))}
            </div>}
            {brief.watch && <p className="today-watch"><strong>{copy.watch}</strong> {brief.watch}</p>}
          </>}
        </section>

        <section id="today-tasks" className="lecture-sheet today-tasks" aria-labelledby="today-tasks-heading">
          <header className="sheet-heading">
            <h2 id="today-tasks-heading">{copy.tasksTitle}</h2>
            <button type="button" className="today-link" onClick={onAllTasks}>{copy.allTasks}</button>
          </header>
          {tasksStatus === "loading" && <LoadingSkeleton className="mt-4" messages={messages} rowCount={2} />}
          {tasksStatus === "error" && <div className="today-state" role="alert">
            <p>{messages.toast.errorDescription}</p>
            <button type="button" className="today-button" onClick={onRetryTasks}>{messages.common.retry}</button>
          </div>}
          {tasksStatus === "ready" && (soon.length === 0
            ? <div className="today-tasks__empty"><strong>{copy.tasksEmpty}</strong><p>{copy.tasksEmptyHint}</p></div>
            : <ul className="today-task-list">
              {soon.slice(0, TASK_LIMIT).map((task) => (
                <li key={task.id}>
                  <button type="button" className="today-check" disabled={busyTaskId === task.id} onClick={() => onToggle(task)}
                    aria-label={interpolate(messages.task.markComplete, { title: task.title })}><Check size={14} aria-hidden="true" /></button>
                  <button type="button" className="today-task" onClick={() => onOpen(task)} aria-label={interpolate(messages.task.openDetails, { title: task.title })}>
                    <strong>{task.title}</strong>
                    <span><em data-urgent={task.dueDate <= todayKey || undefined}>{dueLabel(task)}</em> {courseTabLabel(task.category)}</span>
                  </button>
                </li>
              ))}
            </ul>)}
          {soon.length > TASK_LIMIT && <button type="button" className="today-link" onClick={onAllTasks}>{interpolate(copy.moreTasks, { count: formatNumber(soon.length - TASK_LIMIT, locale) })}</button>}
          {quickEntry}
        </section>
      </div>

      {opened && letter && <NewsLetter key={letter.category} category={letter.category} name={letter.name} count={letter.count} headline={letter.headline}
        origin={opened.origin} closeLabel={copy.closeLetter} onClosed={() => setOpened(null)}>
        {letter.letters.map(({ date, items }) => (
          <section key={date} className="letter__day">
            <h3><time dateTime={date}>{dayLabel(date)}</time> <span>{interpolate(copy.stories, { count: formatNumber(items.length, locale) })}</span></h3>
            <ul>{items.map((item) => <li key={item.url}><NewsStory {...storyProps} date={date} item={item} converted={savedUrls.has(item.url)} /></li>)}</ul>
          </section>
        ))}
        <NewsMore state={older} step={news.mornings.length} onMore={loadOlder} onRetry={news.retry} messages={messages} />
      </NewsLetter>}
    </div>
  );
}
