import type { QuickEntryDraft } from "@/features/tasks/quick-entry";
import type { NewsItem } from "@/types/news";
import type { Task } from "@/types/task";

/** Fills the task form from a story. A closing date that has passed is not reused. */
export function newsTaskDraft(item: NewsItem, category: string, todayKey: string): QuickEntryDraft {
  const deadline = item.task?.dueDate ?? null;
  return {
    title: (item.task?.title ?? item.title).slice(0, 160),
    description: [item.summary, `${item.source}: ${item.url}`].filter(Boolean).join("\n\n"),
    category,
    eventType: item.task?.eventType ?? (item.category === "event" ? "activity" : "task"),
    dueDate: deadline && deadline >= todayKey ? deadline : todayKey,
    dueTime: "",
    needsTimeReview: false,
    dateConflict: null,
  };
}

/** The source link in a task's details marks the story as already saved, on every device. */
export function linkedNewsUrls(tasks: readonly Task[]): ReadonlySet<string> {
  return new Set(tasks.flatMap((task) => task.description.match(/https?:\/\/\S+/g) ?? []));
}
