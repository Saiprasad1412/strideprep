import { test, expect } from "vitest";
import { snapshot } from "./data.js";
import {
  localDay,
  plus,
  apply,
  calendar,
  type Done,
  type Plan,
} from "./calendar.js";
const { days, questions } = snapshot();
test("civil labels across midnight, DST and leap year", () => {
  const instant = new Date("2028-03-01T00:15Z");
  expect(localDay("America/New_York", instant)).toBe("2028-02-29");
  expect(localDay("Pacific/Kiritimati", instant)).toBe("2028-03-01");
  expect(plus("2028-02-28", 2)).toBe("2028-03-01");
  for (const date of ["2026-03-08", "2026-11-01"]) {
    expect(localDay("America/New_York", new Date(date + "T07:30Z"))).toBe(date);
    expect(plus(date)).toBe(date.endsWith("08") ? "2026-03-09" : "2026-11-02");
  }
});
test("90 logical days, partial history, gaps and ordered tasks", () => {
  let today = "2028-02-28",
    plan: Plan | null = null,
    done: Done = {};
  const run = (a: Parameters<typeof apply>[2]) => {
    const next = apply(
      plan,
      done,
      a,
      today,
      1,
      days,
      new Date("2028-02-28T12:00Z"),
    );
    plan = next.plan;
    done = next.done;
    return calendar(plan, done, today, days);
  };
  const initial = run({ type: "start", date: today });
  const id = days[0].ids[0];
  run({ type: "complete", id });
  const before = done[id];
  for (let i = 0; i < 5; i++) {
    const v = run({ type: "skip", date: plus(today, i) });
    expect(v.finish).toBe(plus(initial.finish, i + 1));
    expect(v.days[0].tasks[0]).toEqual({
      id,
      date: today,
      completedAt: before.completedAt,
    });
  }
  run({ type: "undo" });
  run({ type: "break", date: plus(today, 4), end: plus(today, 6) });
  run({ type: "pause" });
  today = plus(today, 9);
  const v = run({ type: "resume" });
  expect(v.days[0].date).toBe(today);
  expect(v.days).toHaveLength(90);
  const tasks = v.days.flatMap((d) => d.tasks);
  expect(tasks.map((t) => t.id)).toEqual(days.flatMap((d) => d.ids));
  expect(new Set(tasks.map((t) => t.id)).size).toBe(424);
  for (const date of new Set(tasks.map((t) => t.date))) {
    const group = tasks.filter((t) => t.date === date);
    expect(group.length).toBeLessThanOrEqual(5);
    expect(
      group.filter(
        (t) => questions.find((q) => q.id === t.id)?.difficulty === "Hard",
      ).length,
    ).toBeLessThanOrEqual(1);
  }
  expect(v.sundays.length).toBeGreaterThan(12);
  for (const d of v.sundays) expect(new Date(d).getUTCDay()).toBe(0);
  run({ type: "complete", id: days[0].ids[1] });
  expect(() => run({ type: "undo" })).toThrow();
});
test("five fully skipped dates then complete the entire template in order", () => {
  const start = "2028-02-27";
  let plan: Plan = { start, run: 1, gaps: [], paused: null };
  let done: Done = {};
  let revision = 1;
  const act = (action: Parameters<typeof apply>[2], date: string) => {
    const next = apply(
      plan,
      done,
      action,
      date,
      ++revision,
      days,
      new Date(date + "T12:00Z"),
    );
    plan = next.plan;
    done = next.done;
  };
  for (let i = 0; i < 5; i++)
    act({ type: "skip", date: plus(start, i) }, start);
  const view = calendar(plan, done, start, days);
  expect(view.finish).toBe(plus(start, 94));
  expect(() => act({ type: "complete", id: days[0].ids[0] }, start)).toThrow();
  for (const day of view.days) {
    for (const task of day.tasks)
      act({ type: "complete", id: task.id }, day.date);
  }
  expect(Object.keys(done).sort()).toEqual(questions.map((q) => q.id).sort());
  expect(() => act({ type: "undo" }, view.finish)).toThrow();
}, 15000);
