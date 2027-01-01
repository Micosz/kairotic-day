import { React, css } from "uebersicht";
import { command as ctlCommand, parse, ctl } from "./lib/ctl.js";
import { Frame, Check, Icon, T, useLang, useNow } from "./lib/components.jsx";
import { quiet, statusCapsule, moreBtn, SPRING, BOUNCE } from "./lib/theme.js";
import { Boat } from "./lib/scene.jsx";
import { courseInk, courseTabLabel } from "./lib/course-ink.js";
import { dateKey, addDays, dueAt, shortDate, time24, countdown, countdownCompact } from "./lib/format.js";

const { useState } = React;

export const command = ctlCommand("state");
export const refreshFrequency = 30000; // Matches the companion's sync interval.
export const className = `top: 36px; left: 404px;`;
export const initialState = { result: null };
export const updateState = (event, previous) => {
  if (event.type === "UB/COMMAND_RAN") return { result: parse(event.output) };
  if (event.type === "RESULT") return { result: event.result.state ? event.result : previous.result };
  return previous;
};

const L = {
  th: {
    title: "งานที่ต้องส่ง",
    all: "ทั้งหมด",
    today: "วันนี้",
    week: "7 วัน",
    overdue: "เลยกำหนด",
    emptyTitle: "ไม่มีงานค้างในมุมนี้",
    emptyHint: "พักสายตาได้เต็มที่เลย",
    done: "ทำเสร็จ",
    next: "งานที่ต้องโฟกัส",
    dueToday: (n) => `วันนี้ ${n} งาน`,
    totalActive: (n) => (n === 0 ? "เคลียร์ครบทุกงาน" : `เหลือทั้งหมด ${n} งาน`),
  },
  en: {
    title: "Due Work",
    all: "All",
    today: "Today",
    week: "7d",
    overdue: "Overdue",
    emptyTitle: "All clear here",
    emptyHint: "Enjoy the quiet desk",
    done: "Mark done",
    next: "Focus next",
    dueToday: (n) => `${n} today`,
    totalActive: (n) => (n === 0 ? "All caught up" : `${n} active`),
  },
};
const MAX_ROWS = 5;
const VIEW_KEYS = ["all", "today", "week", "overdue"];

const views = {
  all: () => true,
  today: (t, today) => t.due_date === today,
  week: (t, today) => t.due_date >= today && t.due_date <= addDays(today, 6),
  overdue: (t, today, now) => dueAt(t).getTime() < now,
};

// Apple Liquid Glass sliding segmented control.
const segmented = css`
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 3px;
  margin-bottom: 14px;
  border-radius: 99px;
  background: var(--TRACK);
  border: 1px solid var(--DIVIDER);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.22);

  .thumb {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc((100% - 6px) / 4);
    border-radius: 99px;
    background: var(--THUMB);
    border: 1px solid rgba(255, 255, 255, 0.28);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 3px 10px rgba(0, 0, 0, 0.22);
    transition: transform 0.36s ${SPRING};
    pointer-events: none;
  }
  button {
    position: relative;
    z-index: 1;
    height: 28px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 500;
    color: var(--QUIET);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }
  button:hover {
    color: var(--INK);
  }
  button[aria-pressed="true"] {
    color: var(--INK);
    font-weight: 600;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 15px;
    height: 15px;
    padding: 0 4px;
    border-radius: 99px;
    font-size: 10px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    background: var(--WARM_BG);
    border: 1px solid var(--WARM_BORDER);
    color: var(--WARM_INK);
  }
`;

const viewStage = css`
  flex: 1;
  display: flex;
  flex-direction: column;
  animation: tf-view-in 0.32s ${SPRING} both;

  @keyframes tf-view-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

const emptyState = css`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 11px;
  padding: 14px 12px 12px 12px;
  border-radius: 16px;
  background: var(--SURFACE);
  border: 1px solid var(--DIVIDER);

  .emblem {
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--SURFACE_STRONG);
    border: 1px solid var(--BORDER_STRONG);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 4px 14px rgba(0, 0, 0, 0.20);
    color: var(--INK);
    display: grid;
    place-items: center;
    animation: tf-float 4.2s ease-in-out infinite;
  }
  .copy {
    min-width: 0;
    text-align: left;
  }
  .headline {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--INK);
    line-height: 1.3;
  }
  .sub {
    font-size: 11.5px;
    color: var(--QUIET);
    margin-top: 2px;
  }

  @keyframes tf-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2.5px); }
  }
`;

const focusCard = css`
  position: relative;
  padding: 13px 14px 14px 14px;
  margin-bottom: 12px;
  border-radius: 18px;
  background: linear-gradient(155deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.06) 100%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.30), 0 10px 24px -10px rgba(0, 0, 0, 0.32);
  transition: transform 0.28s ${SPRING}, border-color 0.22s ${SPRING}, opacity 0.28s ease-out;
  animation: tf-card-in 0.38s ${SPRING} both;

  &:hover {
    transform: translateY(-2px);
    border-color: rgba(255, 255, 255, 0.34);
  }
  &.leaving {
    opacity: 0;
    transform: translateX(14px) scale(0.96);
  }
  .top {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 9px;
    font-size: 11px;
    color: var(--QUIET);
  }
  .course-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 22px;
    padding: 0 9px;
    border-radius: 99px;
    font-size: 11.5px;
    font-weight: 600;
    color: #ffffff;
  }
  .due {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .main {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 11px;
  }
  .main > button {
    margin-top: 2px;
  }
  .title {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.015em;
    color: var(--INK);
    word-break: break-word;
  }
  .bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .countdown-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 10px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    background: var(--ACCENT_BG);
    border: 1px solid var(--ACCENT_BORDER);
    color: #eef5e8;
  }
  .countdown-pill.soon {
    background: var(--WARM_BG);
    border-color: var(--WARM_BORDER);
    color: var(--WARM_INK);
    animation: tf-pulse-warm 2.6s ease-in-out infinite;
  }

  @keyframes tf-card-in {
    from { opacity: 0; transform: translateY(8px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes tf-pulse-warm {
    0%, 100% { box-shadow: 0 0 0 0 rgba(255, 166, 132, 0); }
    50% { box-shadow: 0 0 14px 1px rgba(255, 146, 108, 0.34); }
  }
`;

const list = css`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 10px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.055);
    border: 1px solid rgba(255, 255, 255, 0.09);
    transition: background-color 0.2s ${SPRING}, border-color 0.2s ${SPRING}, transform 0.26s ${BOUNCE}, opacity 0.28s ease-out;
    animation: tf-row-in 0.34s ${SPRING} both;
  }
  li:hover {
    background: rgba(255, 255, 255, 0.11);
    border-color: rgba(255, 255, 255, 0.18);
    transform: translateX(3px);
  }
  li.leaving {
    opacity: 0;
    transform: translateX(14px) scale(0.96);
  }
  .body {
    flex: 1;
    min-width: 0;
  }
  .title {
    font-size: 13.5px;
    font-weight: 500;
    color: var(--INK);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 3px;
    font-size: 11px;
    color: var(--QUIET);
  }
  .course-tag {
    padding: 0 7px;
    height: 18px;
    line-height: 18px;
    border-radius: 99px;
    font-size: 10.5px;
    font-weight: 600;
    color: #ffffff;
  }
  .when {
    font-variant-numeric: tabular-nums;
  }
  .count {
    flex: none;
    font-size: 12px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--INK_SOFT);
    white-space: nowrap;
  }
  .count.soon {
    color: var(--WARM_INK);
  }

  @keyframes tf-row-in {
    from { opacity: 0; transform: translateY(7px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

function Tasks({ result, dispatch }) {
  const [lang, toggleLang] = useLang();
  const [view, setView] = useState("all");
  const [leaving, setLeaving] = useState({});
  const [error, setError] = useState("");
  const now = useNow(1000);
  const l = L[lang];
  const today = dateKey(new Date(now));

  const complete = async (id) => {
    setLeaving((s) => ({ ...s, [id]: true }));
    // Give the boat time to sail off before the refreshed list removes it.
    const [r] = await Promise.all([ctl("complete", id), new Promise((done) => setTimeout(done, 1000))]);
    if (r.ok) dispatch({ type: "RESULT", result: r });
    else {
      setLeaving((s) => ({ ...s, [id]: false }));
      setError(T[lang].failed);
      setTimeout(() => setError(""), 4000);
    }
  };

  const state = result && result.state;
  const signedIn = state && state.signedIn;
  const activeAll = signedIn ? state.tasks.filter((t) => !t.completed) : [];
  const dueTodayCount = activeAll.filter((t) => t.due_date === today).length;
  const overdueCount = activeAll.filter((t) => dueAt(t).getTime() < now).length;
  const fleet = [...activeAll].sort((a, b) => dueAt(a) - dueAt(b)).slice(0, MAX_ROWS);
  const viewIndex = VIEW_KEYS.indexOf(view);

  const headerRight = signedIn ? (
    <span className={statusCapsule} data-warm={dueTodayCount > 0 ? "true" : "false"}>
      {l.dueToday(dueTodayCount)}
    </span>
  ) : null;

  return (
    <Frame
      title={l.title}
      headerRight={headerRight}
      footerNote={signedIn ? l.totalActive(activeAll.length) : null}
      result={result}
      lang={lang}
      toggleLang={toggleLang}
      onResult={(r) => dispatch({ type: "RESULT", result: r })}
      width={394}
      delayMs={70}
      sceneSpace={40}
      scene={fleet.length === 0 ? <Boat key="rest" left="72%" size={40} /> : fleet.map((t, i) => (
        <Boat
          key={t.id}
          left={`${74 - i * 17}%`}
          size={i === 0 ? 42 : 29}
          back={i > 0}
          flag={courseInk(t.category)}
          warm={dueAt(t).getTime() - now < 86400000}
          gone={!!leaving[t.id]}
          delay={i * 160}
        />
      ))}
    >
      {(st, act) => {
        const tasks = st.tasks
          .filter((t) => !t.completed && views[view](t, today, now))
          .sort((a, b) => dueAt(a) - dueAt(b));
        const lead = tasks[0];
        const rest = tasks.slice(1, MAX_ROWS);

        return (
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div className={segmented} role="group">
              <i className="thumb" style={{ transform: `translateX(${viewIndex * 100}%)` }} aria-hidden="true" />
              {VIEW_KEYS.map((v) => (
                <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                  <span>{l[v]}</span>
                  {v === "overdue" && overdueCount > 0 && <span className="badge">{overdueCount}</span>}
                </button>
              ))}
            </div>

            {error && (
              <p role="alert" className={quiet} style={{ color: "var(--WARM_INK)", marginBottom: 8 }}>{error}</p>
            )}

            <div className={viewStage} key={view}>
              {tasks.length === 0 ? (
                <div className={emptyState}>
                  <div className="emblem"><Icon name="spark" size={16} /></div>
                  <div className="copy">
                    <p className="headline">{l.emptyTitle}</p>
                    <p className="sub">{l.emptyHint}</p>
                  </div>
                </div>
              ) : (
                <>
                  {lead && (() => {
                    const left = dueAt(lead).getTime() - now;
                    const soon = left < 86400000;
                    const ink = courseInk(lead.category);
                    const course = courseTabLabel(lead.category);
                    const tm = time24(lead);
                    return (
                      <div className={`${focusCard}${leaving[lead.id] ? " leaving" : ""}`}>
                        <div className="top">
                          {course ? (
                            <span
                              className="course-pill"
                              style={{
                                background: `color-mix(in srgb, ${ink} 40%, transparent)`,
                                border: `1px solid color-mix(in srgb, ${ink} 68%, transparent)`,
                                boxShadow: `0 0 12px color-mix(in srgb, ${ink} 28%, transparent)`,
                              }}
                            >
                              {course}
                            </span>
                          ) : (
                            <span>{l.next}</span>
                          )}
                          <span className="due">{shortDate(lead.due_date, lang)}{tm ? ` ${tm}` : ""}</span>
                        </div>
                        <div className="main">
                          <Check
                            checked={!!leaving[lead.id]}
                            disabled={!st.online || leaving[lead.id]}
                            label={`${l.done}: ${lead.title}`}
                            onClick={() => complete(lead.id)}
                          />
                          <div className="title">{lead.title}</div>
                        </div>
                        <div className="bottom">
                          <span className={`countdown-pill${soon ? " soon" : ""}`}>
                            <Icon name="clock" size={12.5} />
                            {countdown(left, lang)}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {rest.length > 0 && (
                    <ul className={list}>
                      {rest.map((task, idx) => {
                        const left = dueAt(task).getTime() - now;
                        const soon = left < 86400000 ? " soon" : "";
                        const ink = courseInk(task.category);
                        const course = courseTabLabel(task.category);
                        const tm = time24(task);
                        return (
                          <li
                            key={task.id}
                            className={leaving[task.id] ? "leaving" : ""}
                            style={{ animationDelay: `${(idx + 1) * 55}ms` }}
                          >
                            <Check
                              checked={!!leaving[task.id]}
                              disabled={!st.online || leaving[task.id]}
                              label={`${l.done}: ${task.title}`}
                              onClick={() => complete(task.id)}
                            />
                            <div className="body">
                              <div className="title">{task.title}</div>
                              <div className="meta">
                                {course && (
                                  <span
                                    className="course-tag"
                                    style={{
                                      background: `color-mix(in srgb, ${ink} 38%, transparent)`,
                                      border: `1px solid color-mix(in srgb, ${ink} 62%, transparent)`,
                                    }}
                                  >
                                    {course}
                                  </span>
                                )}
                                <span className="when">{shortDate(task.due_date, lang)}{tm ? ` ${tm}` : ""}</span>
                              </div>
                            </div>
                            <span className={`count${soon}`}>{countdownCompact(left, lang)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {tasks.length > MAX_ROWS && (
                    <div>
                      <button className={moreBtn} onClick={() => act("open-web")}>
                        {T[lang].more(tasks.length - MAX_ROWS)}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      }}
    </Frame>
  );
}

export const render = ({ result }, dispatch) => <Tasks result={result} dispatch={dispatch} />;
