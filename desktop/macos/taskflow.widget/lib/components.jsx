import { React } from "uebersicht";
import { sheet, head, bodyPane, footerBar, primary, glassPill, quiet, check, startingNote } from "./theme.js";
import { FONT_FACE_CSS } from "./fonts.js";
import { ctl } from "./ctl.js";
import { River, CrossingBoat } from "./scene.jsx";

const { useState, useEffect } = React;
const LANG_KEY = "taskflow-lang";
const FAST_RETRY_MS = 1000;
const SLOW_RETRY_MS = 2500;
const FAST_ATTEMPTS = 6;
const STARTING_MS = 60000; // At login the companion can come up well after the widgets.

function ensureFonts() {
  if (typeof document === "undefined" || document.getElementById("tf-stationery-fonts")) return;
  const el = document.createElement("style");
  el.id = "tf-stationery-fonts";
  el.textContent = FONT_FACE_CSS;
  document.head.appendChild(el);
}
ensureFonts();

export const T = {
  th: {
    offline: "ออฟไลน์ แสดงข้อมูลล่าสุด",
    signIn: "เข้าสู่ระบบ",
    signInHint: "เชื่อมต่อบัญชีเดียวกับเว็บ Kairotic Day",
    starting: "กำลังเริ่ม Kairotic Day…",
    startingHint: "รอสักครู่ ข้อมูลจะขึ้นเอง",
    missing: "ยังไม่ได้เปิด companion ของ Kairotic Day",
    missingHint: "รันตัวติดตั้งของ Mac อีกครั้ง",
    retry: "ลองอีกครั้ง",
    refresh: "รีเฟรช",
    web: "เปิดเว็บ",
    signOut: "ออกจากระบบ",
    lang: "EN",
    more: (n) => `ดูเพิ่มอีก ${n} รายการ`,
    failed: "ทำไม่สำเร็จ ลองอีกครั้ง",
    synced: "ซิงก์ล่าสุด",
  },
  en: {
    offline: "Offline, showing cached data",
    signIn: "Sign in",
    signInHint: "Connect your Kairotic Day web account",
    starting: "Starting Kairotic Day…",
    startingHint: "Your data will appear on its own",
    missing: "Kairotic Day companion is not running",
    missingHint: "Run the Mac installer again",
    retry: "Try again",
    refresh: "Refresh",
    web: "Open web",
    signOut: "Sign out",
    lang: "ไทย",
    more: (n) => `${n} more on web`,
    failed: "That didn't work, try again",
    synced: "Synced",
  },
};

// Language is shared by all three widgets (same Übersicht origin).
export function useLang() {
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || "th");
  useEffect(() => {
    const onStorage = (e) => e.key === LANG_KEY && setLang(e.newValue || "th");
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const toggle = () => {
    const next = lang === "th" ? "en" : "th";
    localStorage.setItem(LANG_KEY, next);
    setLang(next);
  };
  return [lang, toggle];
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

const ICONS = {
  refresh: <><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></>,
  web: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  prev: <path d="m15 18-6-6 6-6" />,
  next: <path d="m9 18 6-6-6-6" />,
  plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M16 3v4" /><path d="M8 3v4" /><path d="M3 10h18" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  note: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>,
  spark: <><circle cx="12" cy="12" r="9" /><path d="m8.5 12.2 2.3 2.3 4.8-5" /></>,
};

export function Icon({ name, size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
  );
}

// Shared Apple Liquid Glass frame for all three desktop widgets.
// Utility tools live in a hover-revealed glass capsule in the footer so headers stay clean and untruncated.
export function Frame({
  title,
  headerRight,
  footerNote,
  result,
  lang,
  toggleLang,
  width,
  minHeight,
  delayMs = 0,
  scene,
  sky,
  sceneSpace = 0,
  children,
  onResult,
}) {
  useEffect(() => { ensureFonts(); }, []);
  const t = T[lang];
  const [busy, setBusy] = useState(false);
  const act = async (...args) => {
    setBusy(true);
    const r = await ctl(...args);
    setBusy(false);
    if (r.state && onResult) onResult(r);
  };

  const state = result && result.state;
  const signedIn = state && state.signedIn;

  // Only an unreachable companion can recover by waiting; a missing or broken install cannot.
  const offline = !!result && !state && result.error === "companion-offline";
  const [gaveUp, setGaveUp] = useState(false);
  const [retryRun, setRetryRun] = useState(0);
  useEffect(() => {
    setGaveUp(false);
    if (!offline) return undefined;
    const since = Date.now();
    let active = true;
    let attempts = 0;
    let timer = null;
    const pollOnce = async () => {
      if (!active) return;
      if (Date.now() - since > STARTING_MS) {
        setGaveUp(true);
        return;
      }
      attempts += 1;
      const r = await ctl("state");
      if (!active) return;
      if (r.state && onResult) {
        onResult(r);
        return;
      }
      const delay = attempts <= FAST_ATTEMPTS ? FAST_RETRY_MS : SLOW_RETRY_MS;
      timer = setTimeout(pollOnce, delay);
    };
    timer = setTimeout(pollOnce, FAST_RETRY_MS);
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [offline, retryRun]);
  const starting = !result || (offline && !gaveUp);

  // Light and water follow the pointer through CSS variables, without re-rendering.
  const onMouseMove = (e) => {
    const el = e.currentTarget, box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    el.style.setProperty("--px", (x * 2 - 1).toFixed(3));
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  };
  const onMouseLeave = (e) => ["--px", "--mx", "--my"].forEach((v) => e.currentTarget.style.removeProperty(v));

  let body;
  if (starting) {
    body = (
      <div className={startingNote} role="status">
        <div>
          <p style={{ fontWeight: 500, marginBottom: 3 }}>{t.starting}</p>
          <p className={quiet}>{t.startingHint}</p>
        </div>
        <div className="shimmer-stack" aria-hidden="true">
          <i className="shimmer-bar wide" />
          <i className="shimmer-bar mid" />
          <i className="shimmer-bar short" />
        </div>
      </div>
    );
  } else if (!state) {
    body = (
      <div style={{ padding: "14px 2px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <p style={{ fontWeight: 500, marginBottom: 4 }}>{t.missing}</p>
          <p className={quiet}>{t.missingHint}</p>
        </div>
        <div>
          <button
            className={glassPill}
            disabled={busy}
            onClick={() => {
              if (offline) setRetryRun((n) => n + 1);
              act("state");
            }}
          >
            <Icon name="refresh" size={12.5} />
            <span>{t.retry}</span>
          </button>
        </div>
      </div>
    );
  } else if (!signedIn) {
    body = (
      <div style={{ padding: "16px 2px", display: "flex", flexDirection: "column", gap: 12 }}>
        <p className={quiet}>{t.signInHint}</p>
        <div>
          <button className={primary} disabled={busy} onClick={() => act("login")}>{t.signIn}</button>
        </div>
      </div>
    );
  } else {
    body = children(state, act);
  }

  return (
    <div
      className={sheet}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        width,
        minHeight,
        display: "flex",
        flexDirection: "column",
        animationDelay: `${delayMs}ms`,
      }}
    >
      <River close={starting} sky={sky}>{starting ? <CrossingBoat /> : signedIn && scene}</River>

      <header className={head}>
        <div className="title-wrap">
          <h1>{title}</h1>
        </div>
        {headerRight && <div className="actions">{headerRight}</div>}
      </header>

      <div className={bodyPane} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {signedIn && !state.online && (
          <p className={quiet} role="status" style={{ color: "var(--WARM_INK)", marginBottom: 8 }}>{t.offline}</p>
        )}
        {body}
        {sceneSpace > 0 && <div style={{ flex: "none", height: sceneSpace }} />}
      </div>

      <footer className={footerBar}>
        <span className="foot-left">
          {footerNote || <span className="brand">Kairotic <em>Day</em></span>}
        </span>
        <span className="aux">
          {signedIn && (
            <button className={busy ? "busy" : ""} aria-label={t.refresh} title={t.refresh} onClick={() => act("refresh")}>
              <Icon name="refresh" size={12} />
            </button>
          )}
          {state && state.webUrl && (
            <button aria-label={t.web} title={t.web} onClick={() => act("open-web")}>
              <Icon name="web" size={12} />
            </button>
          )}
          <button onClick={toggleLang}>{t.lang}</button>
        </span>
      </footer>
    </div>
  );
}

export function Check({ checked, disabled, label, onClick }) {
  return (
    <button className={check} role="checkbox" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onClick}>
      {checked && (
        <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.2 6.3 4.8 9l5-5.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
