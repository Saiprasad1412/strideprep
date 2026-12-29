import { test, expect } from "vitest";
import { snapshot } from "./data.js";
import { personalized, durations } from "./duration.js";
import { apply, calendar, change } from "./calendar.js";
const { days, questions } = snapshot();
const byId = new Map(questions.map((q) => [q.id, q]));
test("four schedules have unique tasks, both tracks daily, and ordered prerequisites", () => {
  for (const duration of durations) {
    const result = personalized(days, duration);
    expect(result.length).toBe(duration);
    const seen = new Set<string>();
    for (const day of result) {
      const rows = day.ids.map((id) => byId.get(id)!);
      expect(rows.every(Boolean)).toBe(true);
      expect(
        rows.some((q) => q.subject === "DSA") &&
          rows.some((q) => q.subject === "SQL"),
      ).toBe(true);
      expect(
        rows.filter((q) => q.difficulty === "Hard").length,
      ).toBeLessThanOrEqual(1);
      for (const q of rows) {
        expect(seen.has(q.id)).toBe(false);
        expect(q.requires.every((r) => seen.has(r))).toBe(true);
      }
      rows.forEach((q) => seen.add(q.id));
    }
    expect(seen.size).toBe(duration < 90 ? duration * 4 : 424);
    expect(result).toEqual(personalized(days, duration));
    const today = "2027-01-01";
    const { plan, done } = apply(
      null,
      {},
      { type: "start", date: today, duration },
      today,
      1,
      days,
      new Date(today),
    );
    expect(calendar(plan, done, today, days).days).toHaveLength(duration);
  }
  expect(personalized(days, 90)).toEqual(days);
  expect(
    change.safeParse({ type: "start", date: "2027-01-01", duration: 50 })
      .success,
  ).toBe(false);
});
