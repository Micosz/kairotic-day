"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, Settings2 } from "lucide-react";
import { formatDate, formatNumber, interpolate, type Locale, type TranslationMessages } from "@/i18n";
import { courseTabLabel } from "@/features/courses/course-stationery";
import { linkedNewsUrls } from "@/features/news/news-task";
import { useNews } from "@/features/news/use-news";
import { sortTasks } from "@/features/tasks/task-selectors";
import { addDaysToKey, formatClockTime, formatCompactDate, fromDateKey, toDateKey } from "@/lib/date";
import { NEWS_CATEGORIES, type NewsCategory, type NewsItem } from "@/types/news";
import type { Task } from "@/types/task";
import { Brand } from "./brand";
import { LanguageSwitcher } from "./language-switcher";
import { LoadingSkeleton } from "./loading-skeleton";
import { NewsPicture, NewsStory } from "./news-story";

const SOON_DAYS = 7;
const TASK_LIMIT = 6;
const STORY_PREVIEW = 6;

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

export function TodayPanel({
  tasks, tasksStatus, now, locale, messages, busyTaskId, quickEntry,
  onConvert, onOpen, onToggle, onAllTasks, onRetryTasks, onLocaleChange, onSettings,
}: TodayPanelProps) {
  const copy = messages.todayPage;
  const todayKey = toDateKey(now);
  const news = useNews(todayKey);
  const [category, setCategory] = useState<NewsCategory | null>(null);
  const [openedEnvelope, setOpenedEnvelope] = useState<string | null>(null);
  const daysRef = useRef<HTMLDivElement>(null);
  const savedUrls = useMemo(() => linkedNewsUrls(tasks), [tasks]);
  const soon = useMemo(() => {
    const lastDay = addDaysToKey(todayKey, SOON_DAYS);
    return sortTasks(tasks.filter((task) => !task.completed && task.dueDate <= lastDay));
  }, [tasks, todayKey]);

  const brief = news.selected.status === "ready" ? news.selected.value : null;
  const isToday = news.selectedDate === todayKey;
  const latest = news.days.find((day) => day.date !== news.selectedDate);
  // Oldest to newest, with today always at the end even before its news arrives.
  const days = [...news.days.filter((day) => day.date < todayKey)].reverse();
  const todayCount = news.days.find((day) => day.date === todayKey)?.count ?? 0;
  const categories = NEWS_CATEGORIES.filter((option) => brief?.items.some((item) => item.category === option));
  const activeCategory = category && categories.includes(category) ? category : categories[0];
  const inEnvelope = (option: NewsCategory) => brief?.items.filter((item) => item.category === option) ?? [];
  const stories = activeCategory ? inEnvelope(activeCategory) : [];
  // Remembered per morning and topic, so another envelope always starts with its short list.
  const envelopeKey = `${news.selectedDate}/${activeCategory}`;
  const hiddenCount = openedEnvelope === envelopeKey ? 0 : Math.max(0, stories.length - STORY_PREVIEW);

  useEffect(() => {
    const strip = daysRef.current;
    const pressed = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip && pressed) strip.scrollLeft = pressed.offsetLeft - strip.clientWidth + pressed.offsetWidth + 8;
  }, [days.length, news.selectedDate]);

  const storyProps = { todayKey, locale, messages, onConvert };

  function dueLabel(task: Task) {
    const day = task.dueDate < todayKey ? `${copy.overdue} ${formatCompactDate(task.dueDate, locale)}`
      : task.dueDate === todayKey ? copy.dueToday
        : task.dueDate === addDaysToKey(todayKey, 1) ? copy.dueTomorrow
          : formatCompactDate(task.dueDate, locale);
    return task.dueTime ? `${day} ${formatClockTime(task.dueTime, locale)}` : day;
  }

  return (
    <div className="today-page">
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
      <div className="today-grid" data-tasks-first={(news.selected.status === "ready" && !brief) || undefined}>
        <section className="today-news" aria-labelledby="today-news-heading">
          <header className="today-news__header">
            <div>
              <time dateTime={news.selectedDate}>{formatDate(fromDateKey(news.selectedDate), locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</time>
              <h1 id="today-news-heading"><span>{isToday ? copy.newsToday : copy.newsPast}</span></h1>
            </div>
            {brief && <a className="today-jump" href="#today-tasks">
              {soon.length ? interpolate(copy.dueSoon, { count: formatNumber(soon.length, locale) }) : copy.skipToTasks}
            </a>}
            {days.length > 0 && <div ref={daysRef} className="today-days" role="group" aria-label={copy.chooseDay}>
              {[...days, { date: todayKey, count: todayCount }].map((day) => (
                <button key={day.date} type="button" aria-pressed={day.date === news.selectedDate} onClick={() => { news.select(day.date === todayKey ? null : day.date); setCategory(null); }}>
                  <strong>{day.date === todayKey ? copy.today : formatDate(fromDateKey(day.date), locale, { day: "numeric", month: "short" })}</strong>
                  <span className="sr-only"> {day.count ? interpolate(copy.stories, { count: formatNumber(day.count, locale) }) : copy.noStories}</span>
                </button>
              ))}
            </div>}
          </header>

          {news.selected.status === "loading" && <div className="today-loading" role="status">
            <span className="sr-only">{copy.loading}</span><i /><i /><i /><i />
          </div>}
          {news.selected.status === "error" && <div className="today-state" role="alert">
            <h2>{copy.errorTitle}</h2><p>{copy.errorDescription}</p>
            <button type="button" className="today-button" onClick={news.retry}>{messages.common.retry}</button>
          </div>}
          {news.selected.status === "ready" && !brief && <div className="today-state">
            <h2>{latest ? copy.emptyTitle : copy.neverTitle}</h2><p>{latest ? copy.emptyDescription : copy.neverDescription}</p>
            {latest && <button type="button" className="notebook-primary" onClick={() => news.select(latest.date)}>
              {interpolate(copy.openLatest, { date: formatDate(fromDateKey(latest.date), locale, { day: "numeric", month: "short" }) })}
            </button>}
          </div>}

          {brief && <>
            <NewsStory key={brief.lead.url} {...storyProps} lead item={brief.lead} converted={savedUrls.has(brief.lead.url)} />
            {categories.length > 1 && <div className="today-shelf" role="group" aria-label={copy.filter}>
              {categories.map((option) => {
                const letters = inEnvelope(option);
                return (
                  <button key={option} type="button" className="news-envelope" data-category={option} aria-pressed={option === activeCategory} onClick={() => setCategory(option)}>
                    <NewsPicture item={letters.find((item) => item.image) ?? letters[0]} />
                    <span className="news-envelope__label"><strong>{copy[option]}</strong> {formatNumber(letters.length, locale)}</span>
                  </button>
                );
              })}
            </div>}
            {activeCategory && <section className="today-envelope" data-category={activeCategory} aria-labelledby="today-envelope-heading">
              <h2 id="today-envelope-heading">{copy[activeCategory]}</h2>
              <ul className="today-briefs">
                {stories.slice(0, stories.length - hiddenCount).map((item) => <li key={item.url}><NewsStory {...storyProps} item={item} converted={savedUrls.has(item.url)} /></li>)}
              </ul>
              {hiddenCount > 0 && <button type="button" className="today-more" onClick={() => setOpenedEnvelope(envelopeKey)}>
                {interpolate(copy.moreStories, { count: formatNumber(hiddenCount, locale) })}
              </button>}
            </section>}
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
    </div>
  );
}
