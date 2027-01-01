import { React, css } from "uebersicht";
import { command as ctlCommand, parse, ctl } from "./lib/ctl.js";
import { Frame, Check, Icon, T, useLang } from "./lib/components.jsx";
import { Lantern } from "./lib/scene.jsx";
import { glassPill, quiet, moreBtn, SPRING, BOUNCE } from "./lib/theme.js";

const { useState } = React;

export const command = ctlCommand("state");
export const refreshFrequency = 30000;
export const className = `top: 462px; left: 36px;`;
export const initialState = { result: null };
export const updateState = (event, previous) => {
  if (event.type === "UB/COMMAND_RAN") return { result: parse(event.output) };
  if (event.type === "RESULT") return { result: event.result.state ? event.result : previous.result };
  return previous;
};

const L = {
  th: {
    title: "สิ่งที่ต้องทำ",
    add: "เพิ่ม",
    empty: "ยังไม่มีรายการ กด + เพิ่ม เพื่อจดโน้ต",
    toggle: "ติ๊ก",
    summary: (open, total) => (total === 0 ? null : open === 0 ? `ทำครบทั้ง ${total} รายการ` : `เหลือ ${open} จาก ${total} รายการ`),
  },
  en: {
    title: "To-do",
    add: "Add",
    empty: "No notes yet — tap + Add",
    toggle: "Toggle",
    summary: (open, total) => (total === 0 ? null : open === 0 ? `All ${total} done` : `${open} of ${total} left`),
  },
};
const MAX_ROWS = 8;

const list = css`
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    gap: 11px;
    align-items: center;
    min-height: 36px;
    padding: 5px 6px;
    margin: 0 -6px;
    border-radius: 11px;
    border-bottom: 1px solid var(--DIVIDER);
    transition: background-color 0.18s ${SPRING}, transform 0.24s ${BOUNCE}, opacity 0.24s ease-out;
    animation: tf-todo-in 0.34s ${SPRING} both;
  }
  li:last-child {
    border-bottom: 0;
  }
  li:hover {
    background: rgba(255, 255, 255, 0.08);
    transform: translateX(3px);
  }
  li span {
    flex: 1;
    min-width: 0;
    font-size: 13.5px;
    color: var(--INK);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 0.22s ease-out, opacity 0.22s ease-out;
  }
  li.done span {
    text-decoration: line-through;
    text-decoration-color: var(--FAINT);
    color: var(--FAINT);
  }

  @keyframes tf-todo-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;

const emptyWrap = css`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 11px;
  border-radius: 14px;
  background: var(--SURFACE);
  border: 1px solid var(--DIVIDER);
  color: var(--QUIET);
  font-size: 12.5px;

  .icon-orb {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--SURFACE_STRONG);
    border: 1px solid var(--BORDER);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26);
    color: var(--INK_SOFT);
    display: grid;
    place-items: center;
    animation: tf-todo-float 4.6s ease-in-out infinite;
  }

  @keyframes tf-todo-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2px); }
  }
`;

function Todo({ result, dispatch }) {
  const [lang, toggleLang] = useLang();
  const [error, setError] = useState("");
  const l = L[lang];

  const act = async (...args) => {
    const r = await ctl(...args);
    if (r.state) dispatch({ type: "RESULT", result: r });
    if (!r.ok && r.error !== "cancelled") {
      setError(T[lang].failed);
      setTimeout(() => setError(""), 4000);
    }
  };

  const state = result && result.state;
  const signedIn = state && state.signedIn;
  const online = signedIn && state.todoOnline;
  const todosAll = signedIn ? state.todos : [];
  const openCount = todosAll.filter((t) => !t.completed).length;

  // Typing inside desktop-level widgets is unreliable, so adding uses a macOS dialog.
  const add = signedIn ? (
    <button className={glassPill} disabled={!online} onClick={() => act("todo-add")}>
      <Icon name="plus" size={13} />
      <span>{l.add}</span>
    </button>
  ) : null;

  return (
    <Frame
      title={l.title}
      headerRight={add}
      footerNote={signedIn ? l.summary(openCount, todosAll.length) : null}
      result={result}
      lang={lang}
      toggleLang={toggleLang}
      onResult={(r) => dispatch({ type: "RESULT", result: r })}
      width={348}
      delayMs={140}
      sceneSpace={40}
      scene={todosAll.length === 0 ? <Lantern key="rest" left="78%" /> : todosAll.slice(0, MAX_ROWS).map((t, i) => (
        <Lantern key={t.id} left={`${84 - i * 10.5}%`} up={t.completed} delay={i * 700} />
      ))}
    >
      {(st, frameAct) => {
        const todos = [...st.todos].sort((a, b) => a.completed - b.completed);
        return (
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {error && (
              <p role="alert" className={quiet} style={{ color: "var(--WARM_INK)", marginBottom: 6 }}>{error}</p>
            )}
            {todos.length === 0 ? (
              <div className={emptyWrap}>
                <div className="icon-orb"><Icon name="note" size={13.5} /></div>
                <span>{l.empty}</span>
              </div>
            ) : (
              <ul className={list}>
                {todos.slice(0, MAX_ROWS).map((t, i) => (
                  <li key={t.id} className={t.completed ? "done" : ""} style={{ animationDelay: `${i * 45}ms` }}>
                    <Check
                      checked={t.completed}
                      disabled={!st.todoOnline}
                      label={`${l.toggle}: ${t.title}`}
                      onClick={() => act("todo-toggle", t.id, String(!t.completed))}
                    />
                    <span>{t.title}</span>
                  </li>
                ))}
              </ul>
            )}
            {todos.length > MAX_ROWS && (
              <div>
                <button className={moreBtn} onClick={() => frameAct("open-web")}>
                  {T[lang].more(todos.length - MAX_ROWS)}
                </button>
              </div>
            )}
          </div>
        );
      }}
    </Frame>
  );
}

export const render = ({ result }, dispatch) => <Todo result={result} dispatch={dispatch} />;
