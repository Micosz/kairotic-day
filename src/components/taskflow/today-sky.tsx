"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

type Flock = NonNullable<ReturnType<typeof import("./letter-flock").startLetterFlock>>;

function skyAt(hour: number) {
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 16) return "day";
  return hour >= 16 && hour < 19 ? "evening" : "night";
}

/** Where the drawn letters hang when the moving ones are not there: x, y, turn, size and topic. */
const STILL_LETTERS = [[-150, 22, -14, 1, "tech"], [-96, -34, 10, .6, "event"], [-62, 66, 8, 1.25, "politics"], [46, 74, -8, 1.35, "market"], [118, 30, 16, 1, "event"], [152, -24, -10, .75, "tech"], [74, -58, 12, .55, "politics"], [-18, -72, -6, .5, "market"]] as const;

/**
 * The morning over the city, with the news on its way. The view is plain SVG and CSS, so it is there at once.
 * The letters in 3D arrive later, after the first story is on the page.
 */
export function TodaySky({ hour, ready, paused }: { hour: number; ready: boolean; paused: boolean }) {
  const still = useReducedMotion() ?? false;
  const sky = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const flock = useRef<Flock | null>(null);
  const [flying, setFlying] = useState(false);

  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!ready || still || saveData) return;
    let active = true;
    // The words and the first picture go first. Safari has no requestIdleCallback.
    const timer = window.setTimeout(() => {
      void import("./letter-flock").then(({ startLetterFlock }) => {
        if (!active || !canvas.current || !sun.current || !sky.current) return;
        const page = sky.current.parentElement!;
        flock.current = startLetterFlock(canvas.current, {
          sun: sun.current, sky: sky.current, envelopes: () => [...page.querySelectorAll<HTMLElement>(".today-mail .envelope")],
          onLost: () => { flock.current?.dispose(); flock.current = null; setFlying(false); },
        });
        setFlying(flock.current !== null);
      }).catch(() => { /* The drawn letters stay. */ });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); flock.current?.dispose(); flock.current = null; setFlying(false); };
  }, [ready, still]);

  useEffect(() => { flock.current?.pause(paused); }, [paused, flying]);

  return (
    <>
      <div ref={sky} className="today-sky" data-sky={skyAt(hour)} data-flying={flying || undefined} aria-hidden="true">
        <div className="today-sky__stars" />
        <div ref={sun} className="today-sky__sun">
          <svg className="today-sky__letters" viewBox="-190 -110 380 220">
            {STILL_LETTERS.map(([x, y, angle, size, category]) => (
              <g key={`${x}${y}`} data-category={category} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
                <rect x="-15" y="-10" width="30" height="20" rx="1" fill="var(--envelope)" /><path d="M-15-10L0 2 15-10" fill="var(--envelope-flap)" stroke="var(--envelope-inside)" /><circle cy="1" r="3" fill="var(--seal)" />
              </g>
            ))}
          </svg>
        </div>
        <svg className="today-sky__cloud" viewBox="0 0 200 60"><path d="M10 56a16 16 0 0 1 12-30 26 26 0 0 1 48-10 20 20 0 0 1 34 8 18 18 0 0 1 32 4 15 15 0 0 1 48 28z" /></svg>
        <svg className="today-sky__cloud" viewBox="0 0 200 60"><path d="M6 56a14 14 0 0 1 20-22 22 22 0 0 1 40-8 30 30 0 0 1 56-4 18 18 0 0 1 30 10 14 14 0 0 1 36 24z" /></svg>
        <svg className="today-sky__land" data-depth="far" viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
          <path d="M0 128C160 66 300 62 460 104S760 52 930 84s330-50 510 4V240H0z" />
        </svg>
        {/* Bangkok from the river: a stepped tower, a cable bridge and two chedis. */}
        <svg className="today-sky__land" data-depth="city" viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
          <path d="M0 176H46V138H60V126H92V176H124V150H176V112H188V100H222V112H234V176H270V146H330V160H362V96H374V84H386V72H414V84H426V96H438V160H470V134H516V164H560V108H606V164H640V142H700V120H712V64H724V52H738V40H776V54H790V66H802V84H812V128H826V160H862V104H884V92H912V104H920V170H950V240H0z" />
          <path d="M930 240V178H1040L1086 40 1092 14 1098 40 1144 178H1212V136H1252V178H1440V240z" />
          <path d="M1262 184q30-9 35-46 6-26 8-60l3-34 3 34q2 34 8 60 5 37 35 46v20h-92zM1360 190q19-7 23-32 5-18 6-42l2-24 2 24q1 24 6 42 4 25 23 32v16h-62z" />
          <path d="M1086 40L1000 178M1087 58L1026 178M1088 76L1052 178M1098 40L1184 178M1097 58L1158 178M1096 76L1132 178M930 184H1212" fill="none" stroke="var(--sky-low)" strokeWidth="2.5" />
          <path d="M198 116v50M212 116v50M390 100v52M410 100v52M574 122v34M592 122v34M746 70v80M764 70v80M890 112v48M902 112v48" fill="none" stroke="var(--sky-low)" strokeWidth="4" strokeDasharray="4 7" strokeOpacity=".7" />
        </svg>
        <svg className="today-sky__land" data-depth="near" viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
          <path d="M0 196C120 176 220 206 360 200S600 178 760 202s240-14 380-4 200 8 300-10V240H0z" />
        </svg>
        <svg className="today-sky__land" data-depth="desk" viewBox="0 0 1440 240" preserveAspectRatio="xMidYMax slice">
          <path d="M0 226l40-3 52 4 61-5 70 3 48-4 82 5 58-3 74 4 66-5 80 3 52-3 73 5 64-4 82 3 60-5 66 4 74-3 58 4 80-4 62 3 58-4 80 4V240H0z" />
        </svg>
      </div>
      <canvas ref={canvas} className="today-flock" aria-hidden="true" />
    </>
  );
}
