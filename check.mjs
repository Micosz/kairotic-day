// Checks every news file and rebuilds index.json. Run: node check.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const CATEGORIES = ["market", "tech", "politics", "event"];
const EVENT_TYPES = ["task", "study", "activity", "exam", "important", "holiday"];
const problems = [];

const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isText = (value, limit) => typeof value === "string" && value.trim() !== "" && value.length <= limit;
const isLink = (value) => { try { return new URL(value).protocol === "https:"; } catch { return false; } };

function checkStory(where, story) {
  const expect = (ok, message) => { if (!ok) problems.push(`${where}: ${message}`); };
  if (typeof story !== "object" || story === null) return expect(false, "story is missing");
  expect(CATEGORIES.includes(story.category), `category must be one of ${CATEGORIES.join(", ")}`);
  expect(isText(story.title, 200), "title is required, up to 200 characters");
  expect(isText(story.summary, 600), "summary is required, up to 600 characters");
  expect(isText(story.source, 60), "source is required, up to 60 characters");
  expect(isLink(story.url), "url must be a full https link");
  if (story.task === undefined) return;
  expect(isText(story.task?.title, 160), "task.title is required, up to 160 characters");
  expect(story.task?.dueDate === undefined || isDate(story.task.dueDate), "task.dueDate must be YYYY-MM-DD");
  expect(EVENT_TYPES.includes(story.task?.eventType), `task.eventType must be one of ${EVENT_TYPES.join(", ")}`);
}

const days = [];
for (const file of readdirSync("days").sort()) {
  const where = `days/${file}`;
  try {
    const day = JSON.parse(readFileSync(where, "utf8"));
    if (!isDate(day.date) || file !== `${day.date}.json`) problems.push(`${where}: date must match the file name`);
    if (!Array.isArray(day.items)) throw new Error("items must be a list");
    if (day.watch !== undefined && !isText(day.watch, 300)) problems.push(`${where}: watch must be up to 300 characters`);
    const stories = [day.lead, ...day.items];
    stories.forEach((story, index) => checkStory(`${where} ${index ? `item ${index}` : "lead"}`, story));
    if (new Set(stories.map((story) => story?.url)).size !== stories.length) problems.push(`${where}: two stories share one link`);
    days.push({ date: day.date, count: stories.length });
  } catch (error) {
    problems.push(`${where}: ${error.message}`);
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
writeFileSync("index.json", `${JSON.stringify({ days: days.reverse() }, null, 2)}\n`);
console.log(`${days.length} day(s) checked, newest ${days[0]?.date ?? "none"}`);
