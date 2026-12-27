import { expect, test, type Page } from "@playwright/test";

const story = (id: number, category: string, extra = {}) => ({
  category, title: `ข่าวที่ ${id}`, summary: "สรุปสั้น ๆ", source: "Example", url: `https://news.example.com/${id}`, ...extra,
});
const briefs: Record<string, unknown> = {
  "2026-12-27": {
    date: "2026-12-27", watch: "รอตัวเลขเงินเฟ้อ",
    lead: story(1, "event", { title: "เปิดรับ Hackathon", task: { title: "สมัคร Hackathon", dueDate: "2027-01-03", eventType: "activity" } }),
    items: [story(2, "market"), story(3, "tech"), story(4, "tech"), story(5, "tech"), story(6, "tech"), story(7, "tech"), story(8, "tech"), story(10, "tech")],
  },
  "2026-12-24": { date: "2026-12-24", lead: story(9, "politics", { title: "ข่าววันก่อน" }), items: [] },
};

async function open(page: Page, dates: string[], now = "2026-12-27T08:30:00+07:00") {
  await page.route("**/*", (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (hostname !== "127.0.0.1") return route.abort();
    if (pathname === "/api/news") return route.fulfill({ json: { days: dates.map((date) => ({ date, count: 4 })) } });
    if (pathname.startsWith("/api/news/")) return route.fulfill({ json: briefs[pathname.split("/").pop()!] });
    return route.continue();
  });
  await page.addInitScript(() => localStorage.setItem("taskflow.locale", "th"));
  await page.clock.setFixedTime(new Date(now));
  await page.goto("/");
}

test("a story becomes a task with its closing date and stays marked after reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, ["2026-12-27", "2026-12-24"]);
  await expect(page.getByRole("heading", { name: "ข่าวเช้าวันนี้" })).toBeVisible();
  await page.getByRole("button", { name: "เปลี่ยนเป็นงาน: เปิดรับ Hackathon" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator('input[name="title"]')).toHaveValue("สมัคร Hackathon");
  await expect(dialog.locator('input[name="dueDate"]')).toHaveValue("03/01/2027");
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("#today-tasks")).toContainText("สมัคร Hackathon");
  await page.reload();
  await expect(page.getByRole("button", { name: "เพิ่มเป็นงานแล้ว: เปิดรับ Hackathon" })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("envelopes open their own stories and past mornings can be read", async ({ page }) => {
  await open(page, ["2026-12-27", "2026-12-24"]);
  const briefsList = page.locator(".today-briefs > li");
  await expect(briefsList).toHaveCount(1);
  await page.getByRole("button", { name: "สายงานเทค 7" }).click();
  await expect(briefsList).toHaveCount(6);
  await page.getByRole("button", { name: "อ่านอีก 1 เรื่องในซองนี้" }).click();
  await expect(briefsList).toHaveCount(7);
  await page.getByRole("group", { name: "เลือกวันของข่าว" }).getByRole("button", { name: /24 ธ.ค./ }).click();
  await expect(page.getByRole("heading", { name: "ข่าววันก่อน" })).toBeVisible();
});

test("a morning without news leads with tasks and offers the latest round", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, ["2026-12-24"]);
  await expect(page.getByRole("heading", { name: "วันนี้ยังไม่มีข่าวเช้า" })).toBeVisible();
  const [tasks, news] = await Promise.all([page.locator("#today-tasks").boundingBox(), page.locator(".today-news").boundingBox()]);
  expect(tasks!.y).toBeLessThan(news!.y);
  await page.getByRole("button", { name: "อ่านข่าววันที่ 24 ธ.ค." }).click();
  await expect(page.getByRole("heading", { name: "ข่าววันก่อน" })).toBeVisible();
});
