"use client";

import { useCallback, useEffect, useState } from "react";
import type { NewsBrief, NewsDay } from "@/types/news";
import { parseNewsBrief, parseNewsDays } from "./news-format";

type Loaded<T> = { status: "loading" } | { status: "error" } | { status: "ready"; value: T };

const briefs = new Map<string, NewsBrief>();

async function readJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`News answered ${response.status}`);
  return response.json();
}

/** Loads the list of mornings, then the chosen one. A null choice means that day has no news. */
export function useNews(todayKey: string) {
  const [attempt, setAttempt] = useState(0);
  const [days, setDays] = useState<Loaded<NewsDay[]>>({ status: "loading" });
  const [chosen, setChosen] = useState<string | null>(null);
  const [brief, setBrief] = useState<{ key: string; state: Loaded<NewsBrief> } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    readJson("/api/news", controller.signal)
      .then((value) => setDays({ status: "ready", value: parseNewsDays(value) }))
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

  const selectedDate = chosen ?? todayKey;
  const count = days.status === "ready" ? days.value.find((day) => day.date === selectedDate)?.count ?? 0 : 0;
  const available = count > 0;
  // A morning that gains stories later is loaded again.
  const briefKey = `${selectedDate}:${count}`;

  useEffect(() => {
    if (!available || briefs.has(briefKey)) return;
    const controller = new AbortController();
    readJson(`/api/news/${selectedDate}`, controller.signal)
      .then((value) => {
        const parsed = parseNewsBrief(value);
        if (!parsed) throw new Error("Unreadable news");
        // The list can be a minute ahead of the stories, so a short answer is not kept for good.
        if (parsed.items.length + 1 >= count) briefs.set(briefKey, parsed);
        setBrief({ key: briefKey, state: { status: "ready", value: parsed } });
      })
      .catch(() => { if (!controller.signal.aborted) setBrief({ key: briefKey, state: { status: "error" } }); });
    return () => controller.abort();
  }, [attempt, available, briefKey, count, selectedDate]);

  const retry = useCallback(() => {
    setDays((current) => (current.status === "error" ? { status: "loading" } : current));
    setBrief(null);
    setAttempt((value) => value + 1);
  }, []);

  let selected: Loaded<NewsBrief | null>;
  const cached = briefs.get(briefKey);
  if (days.status !== "ready") selected = days;
  else if (!available) selected = { status: "ready", value: null };
  else if (cached) selected = { status: "ready", value: cached };
  else selected = brief?.key === briefKey ? brief.state : { status: "loading" };

  return { days: days.status === "ready" ? days.value : [], selectedDate, selected, select: setChosen, retry };
}
