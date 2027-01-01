import { expect, test, type Page } from "@playwright/test";

const story = (id: number, category: string, extra = {}) => ({
  category, title: `ข่าวที่ ${id}`, summary: "สรุปสั้น ๆ", source: "Example", url: `https://news.example.com/${id}`, ...extra,
});
const briefs: Record<string, unknown> = {
  "2026-12-27": {
    date: "2026-12-27", watch: "รอตัวเลขเงินเฟ้อ",
    lead: story(1, "event", { title: "เปิดรับ Hackathon", task: { title: "สมัคร Hackathon", dueDate: "2027-01-03", eventType: "activity" } }),
    items: [story(2, "market"), story(3, "tech"), story(4, "tech")],
  },
  // Ends with a story that was already told on the 27th.
  "2026-12-26": { date: "2026-12-26", lead: story(5, "tech"), items: [story(6, "market"), story(4, "tech")] },
  "2026-12-24": { date: "2026-12-24", lead: story(9, "politics", { title: "ข่าววันก่อน" }), items: [] },
};

async function open(page: Page, dates: string[], now = "2026-12-27T08:30:00+07:00") {
  await page.route("**/*", (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (hostname !== "127.0.0.1") return route.abort();
    if (pathname === "/api/news") return route.fulfill({ json: { days: dates.map((date) => ({ date, count: 1 })) } });
    if (pathname.endsWith("/picture")) return route.fulfill({ status: 404 });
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

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`an envelope opens into its own stories and folds away again (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await open(page, ["2026-12-27", "2026-12-24"]);
    const envelope = page.getByRole("button", { name: "เปิดซองสายงานเทค 2 ข่าว: ข่าวที่ 3" });
    await envelope.click();
    const letter = page.getByRole("dialog", { name: "สายงานเทค" });
    await expect(letter.getByRole("listitem")).toHaveCount(2);
    await expect(letter.getByRole("status")).toHaveText("หมดแล้ว ไม่มีข่าวเก่ากว่านี้");

    // Escape closes the task form first and leaves the letter open.
    await letter.getByRole("button", { name: "เปลี่ยนเป็นงาน: ข่าวที่ 4" }).click();
    const form = page.getByRole("dialog").filter({ has: page.locator('input[name="title"]') });
    await expect(form).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(form).toBeHidden();
    await expect(letter).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(letter).toBeHidden();
    await expect(envelope).toBeFocused();
    await expect(envelope.locator(".envelope")).toBeVisible();
  });
}

test("earlier mornings continue below the newest one in the same letter", async ({ page }) => {
  await open(page, ["2026-12-27", "2026-12-26", "2026-12-24"]);
  // Politics is quiet this morning, so its envelope comes from the last morning that had some.
  await page.getByRole("button", { name: "เปิดซองการเมือง 1 ข่าว: ข่าววันก่อน" }).click();
  const politics = page.getByRole("dialog", { name: "การเมือง" });
  await expect(politics.getByRole("heading", { name: /24 ธ.ค./ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(politics).toBeHidden();

  await page.getByRole("button", { name: /^เปิดซองสายงานเทค 2 ข่าว/ }).click();
  const tech = page.getByRole("dialog", { name: "สายงานเทค" });
  await expect(tech.getByRole("heading", { name: /^(วันนี้|เมื่อวาน)/ })).toHaveText(["วันนี้ 2 ข่าว", "เมื่อวาน 1 ข่าว"]);
  await expect(tech.getByRole("listitem")).toHaveCount(3);
});

test("before the morning news arrives the latest round stays on the page", async ({ page }) => {
  await open(page, ["2026-12-24"]);
  await expect(page.getByRole("heading", { name: "ข่าวล่าสุด" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ข่าววันก่อน" })).toBeVisible();
});

test("without any news a phone leads with tasks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, []);
  await expect(page.getByRole("heading", { name: "ยังไม่มีข่าวในหน้านี้" })).toBeVisible();
  const [tasks, news] = await Promise.all([page.locator("#today-tasks").boundingBox(), page.locator(".today-news").boundingBox()]);
  expect(tasks!.y).toBeLessThan(news!.y);
});

test("the words show before the pictures, and a letter's first pictures come early", async ({ page }) => {
  let release = () => {};
  const found = new Promise<void>((resolve) => { release = resolve; });
  const asked: string[] = [];
  await open(page, []);
  await page.route("**/api/news", (route) => route.fulfill({ json: { days: [{ date: "2026-12-27", count: 4 }], latest: briefs["2026-12-27"] } }));
  await page.route("**/api/news/2026-12-27/picture?*", async (route) => {
    asked.push(new URL(route.request().url()).searchParams.get("story")!);
    await found;
    await route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675"/>' });
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "เปิดรับ Hackathon" })).toBeVisible();
  await expect.poll(() => new Set(asked).size).toBe(4);
  const before = await page.locator(".news-lead").boundingBox();
  await expect(page.locator(".news-lead img")).toHaveCSS("opacity", "0");
  release();
  await expect.poll(() => page.locator(".news-lead img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1200);
  await expect(page.locator(".news-lead img")).toHaveCSS("opacity", "1");
  expect(await page.locator(".news-lead").boundingBox()).toEqual(before);
});

test("someone who asked for less motion gets the drawn letters instead of the 3D ones", async ({ page }) => {
  await open(page, ["2026-12-27"]);
  await expect(page.getByRole("heading", { name: "เปิดรับ Hackathon" })).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.locator(".today-sky")).not.toHaveAttribute("data-flying");
  await expect(page.locator(".today-sky__letters")).toHaveCSS("opacity", "1");
});
