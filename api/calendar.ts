import { z } from "zod";
import { personalized, type Duration } from "./duration.js";
import type { Catalog } from "./data.js";

export const localDay = (timeZone: string, now: Date) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
// UTC is only an arithmetic coordinate for Gregorian date labels.
export function plus(day: string, n = 1) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const date = z.string().date().regex(/^20/);
const duration = z
  .union([z.literal(30), z.literal(60), z.literal(90), z.literal(100)])
  .optional();
export const change = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start"), date, duration }).strict(),
  z
    .object({
      type: z.literal("restart"),
      duration,
      date,
      confirmation: z.literal("RESTART"),
    })
    .strict(),
  z
    .object({
      type: z.literal("skip"),
      date,
      reason: z.string().trim().max(200).optional(),
    })
    .strict(),
  z.object({ type: z.literal("break"), date, end: date }).strict(),
  z.object({ type: z.literal("pause") }).strict(),
  z.object({ type: z.literal("resume") }).strict(),
  z.object({ type: z.literal("undo") }).strict(),
  z
    .object({ type: z.literal("complete"), id: z.string().min(1).max(80) })
    .strict(),
]);
type Action = z.infer<typeof change>;
type Gap = {
  type: "skip" | "pause" | "break";
  date: string;
  end: string;
  reason?: string;
};
export type Plan = {
  run: number;
  start: string;
  duration?: Duration;
  gaps: Gap[];
  paused: string | null;
};
export type Done = Record<string, { assigned: string; completedAt: string }>;
export class Invalid extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Invalid(message);
}
function reversible(plan: Plan, done: Done) {
  const skip = plan.gaps.filter((g) => g.type === "skip").at(-1);
  return skip &&
    !plan.paused &&
    !Object.values(done).some((c) => c.assigned > skip.date)
    ? skip
    : undefined;
}
export function calendar(
  plan: Plan,
  done: Done,
  today: string,
  template: Catalog["days"],
) {
  const gaps = [...plan.gaps];
  if (plan.paused && plan.paused <= today)
    gaps.push({
      type: "pause",
      date: plan.paused,
      end: today,
    });
  const blocked = new Set<string>();
  for (const g of gaps)
    for (let d = g.date; d <= g.end; d = plus(d)) blocked.add(d);
  let cursor = plan.start;
  const days = personalized(template, plan.duration).map(({ day, ids }) => {
    while (blocked.has(cursor)) cursor = plus(cursor);
    const date = cursor;
    cursor = plus(cursor);
    return {
      day,
      date,
      tasks: ids.map((id) => ({
        id,
        date: done[id]?.assigned ?? date,
        completedAt: done[id]?.completedAt ?? null,
      })),
    };
  });
  const finish = days.at(-1)!.date;
  const sundays: string[] = [];
  for (let d = plan.start; d <= finish; d = plus(d))
    if (new Date(d + "T00:00:00Z").getUTCDay() === 0) sundays.push(d);
  return {
    start: plan.start,
    paused: plan.paused,
    gaps,
    days,
    finish,
    sundays,
    undo: reversible(plan, done)?.date ?? null,
  };
}

export function apply(
  current: Plan | null,
  done: Done,
  a: Action,
  today: string,
  revision: number,
  template: Catalog["days"],
  now: Date,
) {
  if (a.type === "start" || a.type === "restart") {
    check(
      Boolean(current) === (a.type === "restart"),
      "Check your current challenge.",
    );
    check(
      a.date >= today && a.date <= plus(today, 730),
      "Choose today or a date within two years.",
    );
    return {
      plan: {
        run: revision,
        start: a.date,
        duration: a.duration ?? 90,
        gaps: [],
        paused: null,
      } as Plan,
      done: {} as Done,
    };
  }
  check(current, "Start a challenge first.");
  const plan = structuredClone(current);
  const view = calendar(plan, done, today, template);
  const pending = view.days.filter((d) => d.tasks.some((t) => !t.completedAt));
  const latest =
    Object.values(done)
      .map((c) => c.assigned)
      .sort()
      .at(-1) ?? "";
  if (a.type === "resume") {
    check(plan.paused, "Already active.");
    if (today > plan.paused)
      plan.gaps.push({
        type: "pause",
        date: plan.paused,
        end: plus(today, -1),
      });
    plan.paused = null;
  } else {
    check(!plan.paused, "Resume first.");
    check(pending.length, "Challenge finished.");
    switch (a.type) {
      case "complete": {
        const day = pending[0];
        check(
          day.date <= today &&
            day.tasks.some((t) => t.id === a.id && !t.completedAt),
          "Work through the earliest due day first.",
        );
        done = {
          ...done,
          [a.id]: { assigned: day.date, completedAt: now.toISOString() },
        };
        break;
      }
      case "pause":
        plan.paused = [today, plan.start, pending[0].date].sort().at(-1)!;
        break;
      case "undo": {
        const last = reversible(plan, done);
        check(last, "No reversible skip.");
        plan.gaps.splice(plan.gaps.indexOf(last), 1);
        break;
      }
      case "skip":
        check(
          pending.some((d) => d.date === a.date) && a.date >= latest,
          "Select an unfinished study date.",
        );
        plan.gaps.push({ ...a, end: a.date });
        break;
      case "break":
        check(
          a.date >= today &&
            a.date >= plan.start &&
            a.date >= pending[0].date &&
            a.end >= a.date &&
            a.end <= plus(a.date, 365) &&
            pending.some((d) => d.date >= a.date && d.date <= a.end),
          "Choose up to 366 days including unfinished work, starting today or later.",
        );
        plan.gaps.push(a);
    }
  }
  check(
    calendar(plan, done, today, template).finish <= plus(plan.start, 3650),
    "Schedule exceeds ten years.",
  );
  return { plan, done };
}
