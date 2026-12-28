import type { Prisma } from "@prisma/client";
import { course } from "./bank.js";
import { snapshot } from "./data.js";
import { plus } from "./calendar.js";

const questions = new Map(snapshot().questions.map((q) => [q.id, q]));
type EventRow = {
  at: Date;
  itemId: string;
  state: string | null;
  rating: string | null;
  confidence: number | null;
};
export function activity(
  today: string,
  timeZone: string,
  events: EventRow[],
  lessons: Date[],
  mocks: Date[],
) {
  const format = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const counts = new Map<string, number>();
  function add(at: Date) {
    const date = format.format(at);
    counts.set(date, (counts.get(date) ?? 0) + 1);
    return date;
  }
  lessons.forEach(add);
  mocks.forEach(add);
  const seen = new Set<string>();
  const topics = new Map<
    string,
    { name: string; strong: number; weak: number }
  >();
  let reviewed = 0;
  for (const e of events) {
    if (!e.rating && !e.state) continue;
    const date = add(e.at);
    if (e.rating && date >= plus(today, -6) && date <= today) reviewed++;
    const q = questions.get(e.itemId);
    if (!q || seen.has(e.itemId)) continue;
    seen.add(e.itemId);
    const name = q.subject + " · " + q.concept;
    const row = topics.get(name) ?? { name, strong: 0, weak: 0 };
    if (
      e.rating
        ? ["Again", "Hard"].includes(e.rating)
        : e.state === "Needs Revision" || (e.confidence ?? 5) <= 2
    )
      row.weak++;
    else if (
      e.rating
        ? ["Good", "Easy"].includes(e.rating)
        : e.state === "Solved" && (e.confidence ?? 0) >= 4
    )
      row.strong++;
    if (row.weak || row.strong) topics.set(name, row);
  }
  let longest = 0,
    current = 0,
    last = "";
  for (const date of [...counts.keys()].sort()) {
    current = last && plus(last) === date ? current + 1 : 1;
    longest = Math.max(longest, current);
    last = date;
  }
  if (last < plus(today, -1)) current = 0;
  const days = Array.from({ length: 84 }, (_, i) => {
    const date = plus(today, i - 83);
    return { date, count: counts.get(date) ?? 0 };
  });
  return { current, longest, days, reviewed, topics: [...topics.values()] };
}
export async function analytics(
  tx: Prisma.TransactionClient,
  userId: string,
  today: string,
  timeZone: string,
) {
  const where = { userId };
  const events = await tx.practiceEvent.findMany({
    where,
    orderBy: { revision: "desc" },
    select: {
      itemId: true,
      at: true,
      state: true,
      rating: true,
      confidence: true,
    },
  });
  const lessons = await tx.lessonDone.findMany({
    where,
    select: { lesson: true, at: true },
  });
  const results = await tx.mockResult.findMany({
    where,
    select: {
      submitted: true,
      correct: true,
      total: true,
      ratings: { select: { rating: true } },
    },
  });
  const due = await tx.practiceItem.findMany({
    where: { userId, due: { lte: new Date(plus(today, 6)) } },
    select: { due: true },
  });
  const dates = due.map((r) => r.due!.toISOString().slice(0, 10));
  const ratings = results.flatMap((r) => r.ratings.map((x) => x.rating));
  return {
    ...activity(
      today,
      timeZone,
      events,
      lessons.map((l) => l.at),
      results.map((r) => r.submitted),
    ),
    overdue: dates.filter((d) => d < today).length,
    upcoming: Array.from({ length: 7 }, (_, i) => {
      const date = plus(today, i);
      return { date, count: dates.filter((d) => d === date).length };
    }),
    subjects: [...new Set(course.map((l) => l.topic))].map((name) => {
      const group = course.filter((l) => l.topic === name);
      return {
        name,
        total: group.length,
        done: group.filter((l) => lessons.some((d) => d.lesson === l.id))
          .length,
      };
    }),
    mocks: results.length,
    correct: results.reduce((n, r) => n + r.correct, 0),
    total: results.reduce((n, r) => n + r.total, 0),
    ratings: ["Again", "Partial", "Clear"].map((name) => ({
      name,
      count: ratings.filter((r) => r === name).length,
    })),
  };
}
