import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { GET as getPicture } from "@/app/api/news/[date]/picture/route";
import { GET as getDays } from "@/app/api/news/route";
import { parseNewsBrief, parseNewsDays } from "@/features/news/news-format";
import { findPreviewImage, isPublicPage } from "@/features/news/news-preview";
import { linkedNewsUrls, newsTaskDraft } from "@/features/news/news-task";
import { validateTaskForm } from "@/features/tasks/task-validation";

vi.mock("next/cache", () => ({ unstable_cache: (read: unknown) => read }));
vi.mock("next/server", async (original) => ({ ...await original<object>(), after: (task: () => unknown) => void task() }));

const story = { category: "tech", title: "Next.js ออกแพตช์", summary: "เร็วขึ้น", source: "Blog", url: "https://example.com/a" };
const hackathon = {
  ...story, category: "event", title: "เปิดรับ Hackathon", url: "https://example.com/hack",
  task: { title: "สมัคร Hackathon", dueDate: "2027-01-03", eventType: "activity" },
};

describe("news files", () => {
  it("keeps the readable stories when one is malformed or repeated", () => {
    const brief = parseNewsBrief({
      date: "2026-12-27", lead: hackathon, watch: " รอตัวเลขเงินเฟ้อ ",
      items: [story, story, { ...story, url: "javascript:alert(1)" }, { ...story, category: "sport" }, null],
    });
    expect(brief?.lead.task).toEqual(hackathon.task);
    expect(brief?.items.map((item) => item.url)).toEqual(["https://example.com/a"]);
    expect(brief?.watch).toBe("รอตัวเลขเงินเฟ้อ");
  });

  it("rejects a file with no date or no story", () => {
    expect(parseNewsBrief({ date: "2026-02-30", lead: story })).toBeNull();
    expect(parseNewsBrief({ date: "2026-12-27", items: [] })).toBeNull();
  });

  it("lists mornings newest first and skips empty ones", () => {
    expect(parseNewsDays({ days: [{ date: "2026-12-24", count: 7 }, { date: "2026-12-27", count: 9 }, { date: "2026-12-25", count: 0 }, { date: "soon", count: 1 }] }))
      .toEqual([{ date: "2026-12-27", count: 9 }, { date: "2026-12-24", count: 7 }]);
  });
});

describe("turning a story into a task", () => {
  const item = parseNewsBrief({ date: "2026-12-27", lead: hackathon })!.lead;

  it("fills a form that can be saved at once, with the closing date and the source", () => {
    const draft = newsTaskDraft(item, "ทั่วไป", "2026-12-27");
    expect(draft).toMatchObject({ title: "สมัคร Hackathon", dueDate: "2027-01-03", eventType: "activity", category: "ทั่วไป" });
    expect(validateTaskForm(draft)).toEqual({});
    const task = { ...draft, id: "1", completed: false, createdAt: "", updatedAt: "", dueTime: null };
    expect(linkedNewsUrls([task]).has(item.url)).toBe(true);
  });

  it("falls back to today when the closing date has passed", () => {
    expect(newsTaskDraft(item, "ทั่วไป", "2027-01-04").dueDate).toBe("2027-01-04");
  });
});

describe("preview pictures", () => {
  it("reads the picture whatever the attribute order, and resolves relative addresses", () => {
    expect(findPreviewImage(`<meta content='/pic.jpg?a=1&amp;b=2' property='og:image'>`, "https://news.example.com/x/y"))
      .toBe("https://news.example.com/pic.jpg?a=1&b=2");
    expect(findPreviewImage(`<meta name=twitter:image content=http://cdn.example.com/t.png>`, "https://example.com"))
      .toBe("https://cdn.example.com/t.png");
    expect(findPreviewImage(`<meta property="og:image" content="data:image/png;base64,AA">`, "https://example.com")).toBeNull();
    expect(findPreviewImage("<title>x</title>", "https://example.com")).toBeNull();
  });

  it("only visits ordinary public pages", () => {
    expect(isPublicPage("https://www.blognone.com/node/1")).toBe(true);
    for (const url of ["http://example.com", "https://127.0.0.1/", "https://[::1]/", "https://localhost/", "https://example.com:8443/", "https://db.internal/", "https://2130706433/"]) {
      expect(isPublicPage(url), url).toBe(false);
    }
  });
});

describe("the list of mornings", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is read again for each answer, and an expired answer is never served", async () => {
    let days = [{ date: "2026-12-27", count: 6 }];
    const source = vi.fn(async (...request: [string, RequestInit]) => { void request; return Response.json({ days }); });
    vi.stubGlobal("fetch", source);
    await getDays();
    days = [{ date: "2026-12-28", count: 41 }, ...days];
    const response = await getDays();
    expect((await response.json()).days[0]).toEqual({ date: "2026-12-28", count: 41 });
    expect(source.mock.lastCall?.[1].cache).toBe("no-store");
    expect(response.headers.get("cache-control")).not.toContain("stale");
  });

  it("brings the newest morning along without waiting for pictures", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.endsWith("/index.json")) return Response.json({ days: [{ date: "2026-12-28", count: 1 }] });
      if (url.endsWith("/days/2026-12-28.json")) return Response.json({ date: "2026-12-28", lead: story });
      return new Promise(() => {});
    });
    expect((await (await getDays()).json()).latest).toMatchObject({ date: "2026-12-28", lead: { title: story.title } });
  });
});

describe("the picture of a story", () => {
  afterEach(() => vi.unstubAllGlobals());
  const ask = (query: string) => getPicture(new NextRequest(`https://taskflow.test/api/news/2026-12-28/picture?${query}`), { params: Promise.resolve({ date: "2026-12-28" }) });
  const site = (picture: () => Response) => vi.fn(async (url: string) => {
    if (url.endsWith("/days/2026-12-28.json")) return Response.json({ date: "2026-12-28", lead: story });
    const response = url === "https://example.com/pic.png" ? picture() : new Response(`<meta property="og:image" content="https://example.com/pic.png"></head>`);
    return Object.defineProperty(response, "url", { value: url });
  });

  it("is shrunk to its place on the page", async () => {
    const large = await sharp({ create: { width: 2400, height: 1260, channels: 3, background: "#386b9b" } }).png().toBuffer();
    vi.stubGlobal("fetch", site(() => new Response(new Uint8Array(large), { headers: { "content-type": "image/png" } })));
    for (const [query, width] of [["", 416], ["lead&", 1080]] as const) {
      const response = await ask(`${query}story=${encodeURIComponent(story.url)}`);
      expect(await sharp(await response.arrayBuffer()).metadata()).toMatchObject({ format: "webp", width });
      expect(response.headers.get("cache-control")).toContain("immutable");
    }
  });

  it("comes straight from the source when the server is turned away", async () => {
    vi.stubGlobal("fetch", site(() => new Response(null, { status: 403 })));
    const response = await ask(`story=${encodeURIComponent(story.url)}`);
    expect([response.status, response.headers.get("location")]).toEqual([302, "https://example.com/pic.png"]);
  });

  it("is never fetched for an address outside the morning's file", async () => {
    const source = site(() => new Response(null));
    vi.stubGlobal("fetch", source);
    expect((await ask(`story=${encodeURIComponent("https://example.com/other")}`)).status).toBe(404);
    expect(source).toHaveBeenCalledTimes(1);
  });
});
