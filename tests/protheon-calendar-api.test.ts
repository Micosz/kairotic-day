import { describe, expect, it, vi } from "vitest";
import {
  formatProtheonCalendarEvents,
  validateProtheonDateRange,
  type ProtheonCalendarRow,
} from "@/lib/protheon-calendar";
import { GET } from "@/app/api/protheon/events/route";

describe("validateProtheonDateRange", () => {
  it("accepts valid 1..31 day inclusive ranges", () => {
    expect(validateProtheonDateRange("2027-01-02", "2027-01-02")).toEqual({
      ok: true,
      start: "2027-01-02",
      end: "2027-01-02",
    });
    expect(validateProtheonDateRange("2027-01-01", "2027-01-31")).toEqual({
      ok: true,
      start: "2027-01-01",
      end: "2027-01-31",
    });
  });

  it("rejects inverted, >31-day, or invalid calendar dates", () => {
    expect(validateProtheonDateRange("2027-01-10", "2027-01-05").ok).toBe(false);
    expect(validateProtheonDateRange("2027-01-01", "2027-02-01").ok).toBe(false);
    expect(validateProtheonDateRange("2027-02-30", "2027-03-01").ok).toBe(false);
    expect(validateProtheonDateRange(null, "2027-01-05").ok).toBe(false);
  });
});

describe("formatProtheonCalendarEvents", () => {
  it("formats all-day and timed tasks, caps at 20 events and 200-char titles, and sets truncated", () => {
    const rows: ProtheonCalendarRow[] = [
      { due_date: "2027-01-03", due_time: null, title: "Final Exam", event_type: "exam", completed: false },
      { due_date: "2027-01-03", due_time: "14:00:00", title: "Submit lab", event_type: "task", completed: true },
      ...Array.from({ length: 20 }, (_, i) => ({
        due_date: "2027-01-04",
        due_time: null,
        title: `Event ${i} ${"x".repeat(210)}`,
        event_type: "activity",
        completed: false,
      })),
    ];

    const res = formatProtheonCalendarEvents(rows, "2027-01-02T09:00:00Z");
    expect(res.now).toBe("2027-01-02T09:00:00Z");
    expect(res.truncated).toBe(true);
    expect(res.events).toHaveLength(20);
    expect(res.events[0]).toEqual({
      start: "2027-01-03",
      end: "2027-01-04",
      allDay: true,
      title: "[exam] Final Exam",
    });
    expect(res.events[1]).toEqual({
      start: "2027-01-03T14:00:00",
      end: "2027-01-03T14:00:00",
      allDay: false,
      title: "Submit lab (done)",
    });
    expect([...res.events[2].title].length).toBe(200);
  });
});

describe("GET /api/protheon/events", () => {
  it("returns 401 without a valid Bearer token and 400 for bad date ranges", async () => {
    const noAuth = await GET(new Request("https://example.test/api/protheon/events?start=2027-01-02&end=2027-01-03"));
    expect(noAuth.status).toBe(401);
    expect(noAuth.headers.get("cache-control")).toBe("no-store");

    const badRange = await GET(new Request("https://example.test/api/protheon/events?start=2027-01-10&end=2027-01-02", {
      headers: { Authorization: "Bearer a_valid_length_token_123456" },
    }));
    expect(badRange.status).toBe(400);
    expect(badRange.headers.get("cache-control")).toBe("no-store");
  });

  it("returns 503 when Supabase env is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    const res = await GET(new Request("https://example.test/api/protheon/events?start=2027-01-02&end=2027-01-03", {
      headers: { Authorization: "Bearer a_valid_length_token_123456" },
    }));
    expect(res.status).toBe(503);
    vi.unstubAllEnvs();
  });
});
