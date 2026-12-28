import { it, expect } from "vitest";
import { activity } from "./analytics.js";
import { snapshot } from "./data.js";
it("distinguishes no history from a broken streak", () => {
  const empty = activity("2026-12-28", "Asia/Kolkata", [], [], []);
  expect(empty).toMatchObject({
    longest: 0,
    current: 0,
    topics: [],
    reviewed: 0,
  });
  expect(empty.days.every((d) => !d.count)).toBe(true);
  expect(
    activity("2026-12-28", "Asia/Kolkata", [], [new Date("2026-12-26")], []),
  ).toMatchObject({ current: 0, longest: 1 });
});
it("groups local midnight, counts reviews once and uses latest evidence", () => {
  const at = new Date("2026-12-27T18:30Z");
  const event = {
    itemId: snapshot().questions[0].id,
    at,
    state: null,
    rating: "Hard",
    confidence: null,
  };
  const result = activity(
    "2026-12-28",
    "Asia/Kolkata",
    [event, { ...event, rating: "Easy" }],
    [new Date(+at - 1)],
    [at],
  );
  expect(result.days.slice(-2)).toEqual([
    { date: "2026-12-27", count: 1 },
    { date: "2026-12-28", count: 3 },
  ]);
  expect(result).toMatchObject({
    current: 2,
    longest: 2,
    reviewed: 2,
    topics: [{ strong: 0, weak: 1 }],
  });
  expect(
    activity("2026-12-28", "UTC", [event], [new Date(+at - 1)], []).current,
  ).toBe(1);
});
