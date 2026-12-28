"use client";

import { useCallback, useEffect, useState } from "react";
import type { NewsBrief, NewsDay } from "@/types/news";
import { parseLatestNews, parseNewsBrief, parseNewsDays } from "./news-format";

type Loaded<T> = { status: "loading" } | { status: "error" } | { status: "ready"; value: T };

/** Mornings read so far, by date. Kept while the app is open, so coming back to the page is instant. */
let cache: Record<string, NewsBrief> = {};

async function readJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`News answered ${response.status}`);
  return response.json();
}

/** Reads the newest morning first. Older mornings join below it one at a time, as they are asked for. */
export function useNews(todayKey: string) {
  const [attempt, setAttempt] = useState(0);
  const [days, setDays] = useState<Loaded<NewsDay[]>>({ status: "loading" });
  const [depth, setDepth] = useState(1);
  const [briefs, setBriefs] = useState(cache);
  const [failed, setFailed] = useState<readonly string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    readJson("/api/news", controller.signal)
      .then((value) => {
        const latest = parseLatestNews(value);
        // Words without pictures never replace a morning that is already on screen.
        if (latest && (!cache[latest.date] || !latest.picturesPending)) {
          cache = { ...cache, [latest.date]: latest };
          setBriefs(cache);
        }
        setDays({ status: "ready", value: parseNewsDays(value) });
      })
      .catch(() => {
        // Losing signal on the way should not take away a list that is already on screen.
        if (!controller.signal.aborted) setDays((current) => (current.status === "ready" ? current : { status: "error" }));
      });
    return () => controller.abort();
  }, [attempt, todayKey]);

  useEffect(() => {
    // An app left open overnight picks up the new morning when it is opened again.
    const refresh = () => { if (document.visibilityState === "visible") setAttempt((value) => value + 1); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const list = days.status === "ready" ? days.value : [];
  const shown = list.slice(0, depth);
  // The counts are part of the key: a morning that gains stories later is read again.
  const wanted = shown.map((day) => `${day.date}:${day.count}`).join(",");

  useEffect(() => {
    if (!wanted) return;
    const controller = new AbortController();
    for (const entry of wanted.split(",")) {
      const [date, count] = entry.split(":");
      // The list can be a minute ahead of the stories, so a short answer is asked for again next time.
      if (cache[date] && !cache[date].picturesPending && cache[date].items.length + 1 >= Number(count)) continue;
      readJson(`/api/news/${date}`, controller.signal)
        .then((value) => {
          const brief = parseNewsBrief(value);
          if (!brief) throw new Error("Unreadable news");
          cache = { ...cache, [date]: brief };
          setBriefs(cache);
          setFailed((current) => current.filter((other) => other !== date));
        })
        .catch(() => { if (!controller.signal.aborted) setFailed((current) => [...current.filter((other) => other !== date), date]); });
    }
    return () => controller.abort();
  }, [attempt, wanted]);

  const retry = useCallback(() => {
    setDays((current) => (current.status === "error" ? { status: "loading" } : current));
    setFailed([]);
    setAttempt((value) => value + 1);
  }, []);
  const loadOlder = useCallback(() => setDepth((value) => value + 1), []);

  // A morning keeps its old stories on screen while a longer version of it is on the way.
  const mornings = shown.flatMap((day) => {
    const brief = briefs[day.date];
    if (!brief) return [];
    // When the pictures cannot be fetched, the drawings take their place.
    return brief.picturesPending && failed.includes(day.date) ? { ...brief, picturesPending: false } : brief;
  });
  const missing = shown.filter((day) => !briefs[day.date]);
  const reading: "ready" | "error" | "loading" = missing.length === 0 ? "ready" : missing.some((day) => failed.includes(day.date)) ? "error" : "loading";

  const older: "loading" | "error" | "more" | "end" = reading !== "ready" ? reading : depth < list.length ? "more" : "end";

  return {
    /** For the page as a whole. Ready without mornings means no news was ever written. */
    status: days.status !== "ready" ? days.status : mornings.length ? "ready" : reading,
    mornings,
    /** For what comes after the last morning on screen. */
    older,
    loadOlder,
    retry,
  };
}
