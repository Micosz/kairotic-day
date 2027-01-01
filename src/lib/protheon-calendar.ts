export type ProtheonCalendarRow = {
  due_date: string;
  due_time: string | null;
  title: string;
  event_type: string;
  completed: boolean;
};

export type ProtheonCalendarEvent = {
  start: string;
  end: string;
  allDay: boolean;
  title: string;
};

export type ProtheonCalendarResponse = {
  now: string;
  events: ProtheonCalendarEvent[];
  truncated: boolean;
};

const MAX_DAYS_INCLUSIVE = 31;
const MAX_EVENTS = 20;
const MAX_TITLE_CHARS = 200;

export function isValidYmd(value: string | null | undefined): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return Number.isFinite(dt.getTime()) && dt.toISOString().startsWith(value);
}

export function addDaysYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export function validateProtheonDateRange(
  start: string | null,
  end: string | null,
): { ok: true; start: string; end: string } | { ok: false; error: string } {
  if (!isValidYmd(start) || !isValidYmd(end)) {
    return { ok: false, error: "Invalid start or end date. Expected YYYY-MM-DD." };
  }
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const spanDays = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86_400_000) + 1;
  if (spanDays < 1 || spanDays > MAX_DAYS_INCLUSIVE) {
    return { ok: false, error: "Date range must be between 1 and 31 days." };
  }
  return { ok: true, start, end };
}

export function formatProtheonCalendarEvents(
  rows: readonly ProtheonCalendarRow[],
  nowIso = new Date().toISOString(),
): ProtheonCalendarResponse {
  let truncated = rows.length > MAX_EVENTS;
  const events: ProtheonCalendarEvent[] = [];

  for (const row of rows.slice(0, MAX_EVENTS)) {
    const typeTag = row.event_type && row.event_type !== "task" ? `[${row.event_type}] ` : "";
    const doneTag = row.completed ? " (done)" : "";
    const fullTitle = `${typeTag}${row.title}${doneTag}`;
    const chars = [...fullTitle];
    if (chars.length > MAX_TITLE_CHARS) truncated = true;
    const title = chars.slice(0, MAX_TITLE_CHARS).join("");

    if (!row.due_time) {
      events.push({
        start: row.due_date,
        end: addDaysYmd(row.due_date, 1),
        allDay: true,
        title,
      });
    } else {
      const hhmmss = row.due_time.length === 5 ? `${row.due_time}:00` : row.due_time.slice(0, 8);
      const stamp = `${row.due_date}T${hhmmss}`;
      events.push({
        start: stamp,
        end: stamp,
        allDay: false,
        title,
      });
    }
  }

  return { now: nowIso, events, truncated };
}
