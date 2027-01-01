import { React, css } from "uebersicht";
import { command as ctlCommand, parse } from "./lib/ctl.js";
import { Frame, Icon, T, useLang, useNow } from "./lib/components.jsx";
import { glassCircleBtn, glassPill, moreBtn, quiet, SPRING, BOUNCE } from "./lib/theme.js";
import { Orb } from "./lib/scene.jsx";
import { courseInk, courseTabLabel } from "./lib/course-ink.js";
import {
  dateKey,
  fromKey,
  dueAt,
  time24,
  monthParts,
  calendarDays,
  shortDate,
  fullDayLabel,
  WEEKDAYS,
} from "./lib/format.js";

const { useState } = React;

export const command = ctlCommand("state");
export const refreshFrequency = 60000;
export const className = `top: 36px; left: 36px;`;
export const initialState = { result: null };
export const updateState = (event, previous) => {
  if (event.type === "UB/COMMAND_RAN") return { result: parse(event.output) };
  if (event.type === "RESULT") return { result: event.result.state ? event.result : previous.result };
  return previous;
};

const L = {
  th: {
    prev: "เดือนก่อน",
    next: "เดือนถัดไป",
    today: "วันนี้",
    none: "ไม่มีงานส่งในวันนี้",
    count: (n) => `${n} งาน`,
  },
  en: {
    prev: "Previous month",
    next: "Next month",
    today: "Today",
    none: "Nothing due on this day",
    count: (n) => (n === 1 ? "1 task" : `${n} tasks`),
  },
};
const AGENDA_ROWS = 2;

const monthHeading = css`
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  .year {
    font-weight: 400;
    font-size: 16.5px;
    color: var(--QUIET);
    font-variant-numeric: tabular-nums;
  }
`;

const todayMini = css`
  height: 28px !important;
  padding: 0 10px !important;
  font-size: 11.5px !important;
`;

const weekdaysBar = css`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  margin-bottom: 6px;
  span {
    font-size: 11px;
    font-weight: 500;
    color: var(--QUIET);
    letter-spacing: 0.01em;
  }
  .sun {
    color: var(--SUN_INK);
  }
`;

const gridWrap = css`
  min-height: 192px;
  overflow: hidden;
`;

const grid = css`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: 32px;
  align-content: start;
  text-align: center;

  &[data-dir="1"] { animation: tf-month-next 0.34s ${SPRING} both; }
  &[data-dir="-1"] { animation: tf-month-prev 0.34s ${SPRING} both; }

  button {
    position: relative;
    height: 32px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 2px;
  }
  button .n {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    line-height: 26px;
    font-weight: 400;
    transition: background-color 0.18s ${SPRING}, transform 0.24s ${BOUNCE}, box-shadow 0.22s ${SPRING}, color 0.18s ${SPRING};
  }
  button:hover .n {
    background: var(--SURFACE_HOVER);
    transform: scale(1.08);
  }
  button.out {
    color: var(--FAINT);
  }
  button.sun:not(.out):not(.today) {
    color: var(--SUN_INK);
  }
  button[aria-pressed="true"] .n {
    background: rgba(255, 255, 255, 0.18);
    box-shadow: inset 0 0 0 1.25px rgba(255, 255, 255, 0.72), 0 2px 10px rgba(0, 0, 0, 0.18);
    font-weight: 600;
    color: var(--INK);
    animation: tf-day-pop 0.32s ${BOUNCE};
  }
  button.today .n {
    background: var(--ORB_BG);
    color: var(--ORB_INK);
    font-weight: 600;
    box-shadow: 0 2px 12px rgba(255, 255, 255, 0.32);
    animation: tf-today-glow 3.8s ease-in-out infinite;
  }
  button.today[aria-pressed="true"] .n {
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.28), 0 3px 16px rgba(255, 255, 255, 0.42);
  }
  .ink {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0px;
    display: flex;
    justify-content: center;
    gap: 3px;
    pointer-events: none;
  }
  .ink i {
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    transition: transform 0.22s ${BOUNCE};
  }
  button:hover .ink i {
    transform: scale(1.3);
  }

  @keyframes tf-month-next {
    from { opacity: 0; transform: translateX(16px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes tf-month-prev {
    from { opacity: 0; transform: translateX(-16px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes tf-day-pop {
    0% { transform: scale(0.84); }
    55% { transform: scale(1.12); }
    100% { transform: scale(1); }
  }
  @keyframes tf-today-glow {
    0%, 100% { box-shadow: 0 2px 10px rgba(255, 255, 255, 0.26); }
    50% { box-shadow: 0 2px 18px rgba(255, 255, 255, 0.46); }
  }
`;

const agendaTray = css`
  margin-top: 10px;
  padding: 9px 11px;
  border-radius: 15px;
  background: var(--SURFACE);
  border: 1px solid var(--BORDER);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.20);

  .tray-inner {
    animation: tf-agenda-swap 0.28s ${SPRING} both;
  }
  .date-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--INK);
  }
  .date-left {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .date-left svg {
    color: var(--QUIET);
    flex: none;
  }
  .cnt {
    font-size: 11px;
    font-weight: 500;
    color: var(--QUIET);
    font-variant-numeric: tabular-nums;
  }
  .items {
    min-height: 46px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 5px;
  }
  .empty {
    font-size: 12px;
    color: var(--FAINT);
    padding: 4px 0;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 24px;
    padding: 0 8px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.09);
    animation: tf-row-in 0.3s ${SPRING} both;
  }
  .row .dot {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }
  .row .tt {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    font-weight: 500;
    color: var(--INK);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row .meta {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--QUIET);
    font-variant-numeric: tabular-nums;
  }
  .row .course {
    padding: 0 6px;
    height: 17px;
    line-height: 17px;
    border-radius: 99px;
    font-size: 10.5px;
    font-weight: 600;
    color: #ffffff;
  }

  @keyframes tf-agenda-swap {
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes tf-row-in {
    from { opacity: 0; transform: translateX(-6px); }
    to { opacity: 1; transform: translateX(0); }
  }
`;

function Calendar({ result, dispatch }) {
  const [lang, toggleLang] = useLang();
  const now = useNow(60000);
  const today = dateKey(new Date(now));
  const thisMonth = new Date(fromKey(today).getFullYear(), fromKey(today).getMonth(), 1);
  const [month, setMonth] = useState(thisMonth);
  const [navDir, setNavDir] = useState(0);
  const [picked, setPicked] = useState(today);
  const l = L[lang];

  const shift = (n) => {
    setNavDir(n);
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  };
  const goToday = () => {
    setNavDir(month > thisMonth ? -1 : 1);
    setMonth(thisMonth);
    setPicked(today);
  };

  const away = month.getTime() !== thisMonth.getTime();
  const { month: mName, year } = monthParts(month, lang);

  const nav = (
    <>
      {away && (
        <button className={`${glassPill} ${todayMini}`} onClick={goToday}>
          {l.today}
        </button>
      )}
      <button className={glassCircleBtn} aria-label={l.prev} title={l.prev} onClick={() => shift(-1)}>
        <Icon name="prev" size={14} />
      </button>
      <button className={glassCircleBtn} aria-label={l.next} title={l.next} onClick={() => shift(1)}>
        <Icon name="next" size={14} />
      </button>
    </>
  );

  const titleEl = (
    <span className={monthHeading}>
      <span>{mName}</span>
      <span className="year">{year}</span>
    </span>
  );

  return (
    <Frame
      title={titleEl}
      headerRight={nav}
      result={result}
      lang={lang}
      toggleLang={toggleLang}
      onResult={(r) => dispatch({ type: "RESULT", result: r })}
      width={348}
      minHeight={406}
      delayMs={0}
      sky={<Orb now={now} />}
    >
      {(state, act) => {
        const byDay = {};
        for (const t of state.tasks) {
          if (!t.completed) (byDay[t.due_date] = byDay[t.due_date] || []).push(t);
        }
        const dayTasks = (byDay[picked] || []).sort((a, b) => dueAt(a) - dueAt(b));
        const pickedHeader = picked === today
          ? `${l.today} ${shortDate(picked, lang)}`
          : fullDayLabel(picked, lang);

        return (
          <div>
            <div className={weekdaysBar}>
              {WEEKDAYS[lang].map((w, i) => (
                <span key={w} className={i === 0 ? "sun" : ""}>{w}</span>
              ))}
            </div>

            <div className={gridWrap}>
              <div className={grid} key={month.getTime()} data-dir={navDir}>
                {calendarDays(month).map((key) => {
                  const d = fromKey(key);
                  const tasks = byDay[key] || [];
                  const colors = [...new Set(tasks.map((t) => courseInk(t.category)))].slice(0, 3);
                  const classes = [
                    d.getMonth() !== month.getMonth() ? "out" : "",
                    d.getDay() === 0 ? "sun" : "",
                    key === today ? "today" : "",
                  ].filter(Boolean).join(" ");
                  return (
                    <button
                      key={key}
                      aria-pressed={picked === key}
                      onClick={() => setPicked(key)}
                      aria-label={`${shortDate(key, lang)}${tasks.length ? `, ${tasks.length}` : ""}`}
                      className={classes}
                    >
                      <span className="n">{d.getDate()}</span>
                      {colors.length > 0 && (
                        <span className="ink">
                          {colors.map((c) => (
                            <i key={c} style={{ background: c, boxShadow: `0 0 6px ${c}` }} />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={agendaTray}>
              <div className="tray-inner" key={picked}>
                <div className="date-bar">
                  <span className="date-left">
                    <Icon name="calendar" size={12.5} />
                    <span>{pickedHeader}</span>
                  </span>
                  <span className="cnt">{l.count(dayTasks.length)}</span>
                </div>
                <div className="items">
                  {dayTasks.length === 0 ? (
                    <p className={`empty ${quiet}`}>{l.none}</p>
                  ) : (
                    dayTasks.slice(0, AGENDA_ROWS).map((t, i) => {
                      const ink = courseInk(t.category);
                      const course = courseTabLabel(t.category);
                      const tm = time24(t);
                      return (
                        <div key={t.id} className="row" style={{ animationDelay: `${i * 55}ms` }}>
                          <i className="dot" style={{ background: ink, boxShadow: `0 0 6px ${ink}` }} />
                          <span className="tt">{t.title}</span>
                          <span className="meta">
                            {course && (
                              <span
                                className="course"
                                style={{
                                  background: `color-mix(in srgb, ${ink} 42%, transparent)`,
                                  border: `1px solid color-mix(in srgb, ${ink} 62%, transparent)`,
                                }}
                              >
                                {course}
                              </span>
                            )}
                            {tm && <span>{tm}</span>}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
                {dayTasks.length > AGENDA_ROWS && (
                  <button className={moreBtn} onClick={() => act("open-web")}>
                    {T[lang].more(dayTasks.length - AGENDA_ROWS)}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      }}
    </Frame>
  );
}

export const render = ({ result }, dispatch) => <Calendar result={result} dispatch={dispatch} />;
