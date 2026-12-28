import { it, expect } from "vitest";
import { bank, course } from "./bank.js";
import { correct } from "./interviews.js";
it("has complete, distinct sets and lesson references", () => {
  expect(new Set(bank.map((s) => s.key)).size).toBe(14);
  expect(new Set(bank.map((s) => s.mode)).size).toBe(6);
  expect(new Set(course.map((l) => l.id)).size).toBe(112);
  expect(new Set(course.map((l) => l.topic)).size).toBe(7);
  for (const s of bank) {
    expect(s.questions.some((q) => q.rubric)).toBe(true);
    expect(s.questions.some((q) => q.allowed.length)).toBe(true);
    for (const q of s.questions) {
      expect(q.why && q.prompt).toBeTruthy();
      expect(Boolean(q.rubric)).toBe(!q.allowed.length);
      expect(correct(q, "")).toBe(false);
      for (const key of q.allowed) {
        expect(correct(q, " " + key.toUpperCase() + " ")).toBe(true);
        if (q.options) expect(q.options).toContain(key);
      }
    }
  }
});
it("accepts integral decimals but never evaluates expressions", () => {
  const q = bank[0].questions[0];
  expect(correct(q, "+02.00")).toBe(true);
  for (const input of ["1+1", "2e0", "2.1", "0x2", "2;", "2 or 3"])
    expect(correct(q, input)).toBe(false);
});
