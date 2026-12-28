import { test, expect } from "vitest";
import { advance } from "./practice.js";
import { localDay } from "./calendar.js";
test("review steps use civil dates across DST and reset from the actual review day", () => {
  const today = localDay("America/New_York", new Date("2026-03-08T04:30Z"));
  expect(today).toBe("2026-03-07");
  const steps = [1, 3, 7, 14, 30];
  const due = (stage: number, r: Parameters<typeof advance>[1]) =>
    advance(stage, r, today, steps).due.toISOString().slice(0, 10);
  expect([-1, 0, 1, 2, 3, 4].map((i) => due(i, "Good"))).toEqual([
    "2026-03-08",
    "2026-03-10",
    "2026-03-14",
    "2026-03-21",
    "2026-04-06",
    "2026-04-06",
  ]);
  expect(due(3, "Again")).toBe("2026-03-08");
  expect(due(3, "Hard")).toBe("2026-03-14");
  expect(due(1, "Easy")).toBe("2026-03-21");
});
