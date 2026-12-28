"use client";

import { useEffect, useRef } from "react";
import type { TranslationMessages } from "@/i18n";

interface NewsMoreProps {
  state: "loading" | "error" | "more" | "end";
  /** Changes with every morning that arrives, so a day without stories here leads on to the next. */
  step: number;
  onMore: () => void;
  onRetry: () => void;
  messages: TranslationMessages;
}

/** The foot of a letter: reaching it brings in the morning before. */
export function NewsMore({ state, step, onMore, onRetry, messages }: NewsMoreProps) {
  const foot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state !== "more" || !foot.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) onMore(); },
      { root: foot.current.closest("[data-letter-page]"), rootMargin: "0px 0px 600px" });
    observer.observe(foot.current);
    return () => observer.disconnect();
  }, [onMore, state, step]);

  return (
    <div ref={foot} className="letter__foot" role="status">
      {state === "end" ? messages.todayPage.noOlder : state === "error" ? <>
        <span>{messages.todayPage.errorTitle}</span>
        <button type="button" className="today-button" onClick={onRetry}>{messages.common.retry}</button>
      </> : messages.todayPage.loadingOlder}
    </div>
  );
}
