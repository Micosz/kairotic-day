"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { Landmark, Laptop, TrendingUp, Trophy, X } from "lucide-react";
import type { NewsCategory } from "@/types/news";
import { createLetterMotion } from "./letter-motion";
import { useDialogA11y } from "./use-dialog-a11y";

export const categoryIcons = { market: TrendingUp, tech: Laptop, politics: Landmark, event: Trophy } satisfies Record<NewsCategory, unknown>;

const paper = { viewBox: "0 0 300 200", preserveAspectRatio: "none", "aria-hidden": true } as const;
const FLAP = "M7 0H293Q300 0 298 5Q297 8 291 11L162 90Q150 97 138 90L9 11Q3 8 2 5Q0 0 7 0z";

const Rear = () => <svg {...paper}><rect width="300" height="200" rx="7" fill="var(--envelope-inside)" /></svg>;
const Pocket = () => (
  <svg {...paper}>
    <path d="M0 5L138 86Q150 93 162 86L300 5V193a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" fill="var(--envelope)" />
    <path d="M0 5L138 86Q150 93 162 86L300 5" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.5" />
  </svg>
);

/** Wax pressed over the point of the flap, with the topic's own sign. */
function Seal({ category }: { category: NewsCategory }) {
  const Icon = categoryIcons[category];
  return (
    <span className="wax-seal" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <path d="M31 2c6-1 9 3 14 4s10 3 12 8 1 9 3 14 1 10-2 14-3 9-7 13-9 3-14 5-10 1-14-1-9-2-13-6-3-9-6-13S0 31 3 26s2-9 6-13 8-4 12-6 6-4 10-5z" fill="var(--seal)" />
        <path d="M31 2c6-1 9 3 14 4s10 3 12 8 1 9 3 14" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="32" cy="32" r="21" fill="rgb(0 0 0 / .13)" /><path d="M13 41a21 21 0 0 0 38 0" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" />
      </svg>
      <Icon strokeWidth={1.9} />
    </span>
  );
}

interface EnvelopeText {
  category: NewsCategory;
  name: string;
  count: string;
  headline: string;
}

function Flap({ category, name, count }: Omit<EnvelopeText, "headline">) {
  return (
    <>
      <svg {...paper}><path d={FLAP} fill="var(--envelope-flap)" /><path d="M9 11L138 90Q150 97 162 90L291 11" fill="none" stroke="var(--envelope-inside)" strokeOpacity=".6" strokeWidth="1.5" /></svg>
      <span className="envelope__topic"><strong>{name}</strong> {count}</span>
      <Seal category={category} />
    </>
  );
}

/** The envelope leans towards the mouse. The angles are used in today.css. */
function lean(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const { style, offsetWidth, offsetHeight } = event.currentTarget;
  const box = event.currentTarget.getBoundingClientRect();
  style.setProperty("--lean-y", `${((event.clientX - box.x) / offsetWidth - 0.5) * 16}deg`);
  style.setProperty("--lean-x", `${((event.clientY - box.y) / offsetHeight - 0.5) * -14}deg`);
}

/** A sealed envelope on the desk with its first headline written on the front. */
export function NewsEnvelope({ label, onOpen, ...text }: EnvelopeText & { label: string; onOpen: (envelope: HTMLElement) => void }) {
  return (
    <button type="button" className="news-envelope" data-category={text.category} aria-haspopup="dialog" aria-label={label} onPointerMove={lean}
      onClick={(event) => { const envelope = event.currentTarget.querySelector<HTMLElement>(".envelope"); if (envelope) onOpen(envelope); }}>
      <span className="envelope">
        <span className="envelope__layer"><Rear /></span>
        <span className="envelope__layer"><Pocket /><span className="envelope__headline">{text.headline}</span></span>
        <span className="envelope__layer"><Flap {...text} /></span>
      </span>
    </button>
  );
}

interface NewsLetterProps extends EnvelopeText {
  /** The envelope this letter came out of. It returns there when closed. */
  origin: HTMLElement;
  closeLabel: string;
  onClosed: () => void;
  children: ReactNode;
}

/** The letter from one envelope: pulled out, unfolded in three, then read like any page. */
export function NewsLetter({ origin, closeLabel, onClosed, children, ...text }: NewsLetterProps) {
  const still = useReducedMotion() ?? false;
  const titleId = useId();
  const stage = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const motion = useRef<{ close: () => void } | null>(null);
  const finish = useRef(onClosed);
  useEffect(() => { finish.current = onClosed; }, [onClosed]);

  useLayoutEffect(() => {
    // Same size as the envelope on the desk, so the headline breaks at the same words.
    stage.current!.style.setProperty("--envelope-width", `${origin.offsetWidth}px`);
    const find = (name: string) => stage.current!.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    const controls = createLetterMotion({
      dim: find("dim"), rear: find("rear"), pocket: find("pocket"), flap: find("flap"), fold: find("fold"), letter: find("letter"),
    }, origin);
    let active = true;
    let closing = false;
    const opened = controls.open(still).then(() => { if (active && !closing) page.current?.focus({ preventScroll: true }); });
    motion.current = {
      close() {
        if (closing) return;
        closing = true;
        // Pressing close halfway lets the letter finish opening first, so nothing jumps.
        void opened.then(() => (active ? controls.close(still) : undefined)).then(() => {
          if (!active) return;
          finish.current();
          origin.closest("button")?.focus({ preventScroll: true });
        });
      },
    };
    return () => { active = false; controls.dispose(); };
  }, [origin, still]);

  const close = useCallback(() => {
    // The task form opens on top of the letter. Escape then belongs to the form alone.
    if ([...document.querySelectorAll('[aria-modal="true"]')].some((dialog) => dialog !== stage.current)) return;
    motion.current?.close();
  }, []);
  useDialogA11y(true, stage, close);

  return createPortal(
    <div ref={stage} className="today-page letter-stage" data-category={text.category} role="dialog" aria-modal="true" aria-labelledby={titleId}
      onClick={(event) => { if (!(event.target as HTMLElement).closest('[data-part="letter"]')) close(); }}>
      <div className="letter-stage__dim" data-part="dim" />
      <div className="letter-stage__envelope" data-part="rear" aria-hidden="true"><Rear /></div>
      <div className="letter-stage__envelope" data-part="flap" aria-hidden="true">
        <div className="letter-stage__face"><Flap {...text} /></div>
        <div className="letter-stage__face letter-stage__lining"><svg {...paper}><path d={FLAP} fill="var(--news-tint)" /><path d="M24 8H276L155 81Q150 84 145 81z" fill="none" stroke="var(--envelope-inside)" strokeWidth="2" strokeDasharray="7 5" /></svg></div>
      </div>
      <div className="letter-box letter-fold" data-part="fold" aria-hidden="true" inert>
        {[0, 1, 2].map((panel) => <div key={panel}><div className="letter-stage__face" />{panel !== 1 && <div className="letter-stage__face letter-fold__back">{panel === 0 && text.name}</div>}</div>)}
      </div>
      <div className="letter-stage__envelope" data-part="pocket" aria-hidden="true"><Pocket /><span className="envelope__headline">{text.headline}</span></div>
      <div className="letter-box letter" data-part="letter">
        <div ref={page} className="letter__scroll" data-letter-page tabIndex={-1}>
          <div className="letter__page">
            <h2 id={titleId}>{text.name}</h2>
            {children}
          </div>
        </div>
        <button type="button" className="letter__close" aria-label={closeLabel} onClick={close}><X size={20} aria-hidden="true" /></button>
      </div>
    </div>,
    document.querySelector(".app-canvas") ?? document.body,
  );
}
