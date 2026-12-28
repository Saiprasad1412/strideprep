import { expect, vi } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { snapshot, db, readCatalog } from "./data.js";
import { plus } from "./calendar.js";
export async function practiceChecks(a: string, b: string) {
  const app = request(createApp(async () => snapshot()));
  const base = "/api/auth/challenge",
    path = base + "/practice";
  const get = async (cookie = a, url = path) =>
    (await app.get(url).set("Cookie", cookie).expect(200)).body;
  const send = (action: object, { revision, token } = view, cookie = a) =>
    app
      .post(path)
      .set("Origin", "http://127.0.0.1:5173")
      .set("Cookie", cookie)
      .send({ revision, token, action });
  let view = await get();
  const save = async (action: object) => {
    view = (await send(action).expect(200)).body;
  };
  const race = async (action: object) => {
    const responses = await Promise.all([send(action), send(action)]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    view = await get();
  };
  await app.get(path).expect(401);
  await app.post(path).set("Cookie", a).send({}).expect(403);
  expect(view.items[0].state).toBe("Solved");
  const report = base + "/analytics";
  const empty = (await get(b, report)).analytics;
  expect(empty).toMatchObject({
    current: 0,
    longest: 0,
    topics: [],
    reviewed: 0,
    mocks: 0,
  });
  expect(empty.days.every((d: { count: number }) => d.count === 0)).toBe(true);
  const baseline = (await get(a, report)).analytics.days.at(-1).count;
  const id = view.eligible[1],
    future = snapshot().days[89].ids[0];
  const details = {
    type: "details",
    id,
    notes: "private",
    bookmark: true,
    mistake: "Wrong join",
  };
  await send({ ...details, userId: "x" }).expect(400);
  await send({ ...details, notes: "a".repeat(2001) }).expect(400);
  await send(details, view, b).expect(409);
  await save(details);
  const attempt = { type: "attempt", id, state: "Solved", confidence: 2 };
  await race({ ...attempt, id: future });
  const before = await get(a, base);
  expect(before.schedule.days[89].tasks[0].completedAt).toBeNull();
  await race(attempt);
  await save(attempt);
  const after = await get(a, base);
  expect(after.revision).toBe(before.revision + 1);
  expect(after.schedule.days[0].tasks[1].completedAt).toBeTruthy();
  const item = () => view.items.find((i: { id: string }) => i.id === id);
  expect(item()).toMatchObject({
    notes: "private",
    bookmark: true,
    mistake: "Wrong join",
    confidence: 2,
    state: "Solved",
    due: plus(view.today),
  });
  expect(item().events).toHaveLength(2);
  const real = await get(a, report);
  expect(real.analytics.days.at(-1).count).toBe(baseline + 3);
  expect(
    real.analytics.topics.reduce(
      (n: number, t: { weak: number }) => n + t.weak,
      0,
    ),
  ).toBe(2);
  expect(real.schedule).toEqual(after.schedule);
  expect((await get(b, report)).analytics).toEqual(empty);
  await save({ ...attempt, state: "Needs Revision" });
  expect(view.weak.length).toBeGreaterThan(0);
  await save({ type: "settings", daily: 1, intervals: [1, 3, 7, 14, 30] });
  await save({ type: "card", prompt: "Why index?", answer: "Reduce scans" });
  const card = view.items.find((i: { prompt: string }) => i.prompt);
  await save({
    type: "card",
    id: card.id,
    prompt: "Index tradeoff?",
    answer: "Write cost",
  });
  const review = { type: "review", id, rating: "Good" };
  await race(review);
  expect(item().due).toBe(plus(view.today));
  expect(item().events).toHaveLength(4);
  await send(review).expect(400);
  await send({ ...review, id: card.id }).expect(400);
  const other = await get(b);
  expect(other.items).toEqual([]);
  await send({ ...review, id: card.id }, other, b).expect(400);
  await save({ type: "settings", daily: 2, intervals: [2, 4, 8, 16, 32] });
  await race({ ...review, id: card.id, rating: "Easy" });
  expect(
    view.items.find((i: { id: string }) => i.id === card.id),
  ).toMatchObject({ answer: "Write cost", due: plus(view.today, 4) });
  expect(
    await db.$queryRaw`select has_table_privilege('"PracticeEvent"','UPDATE') or has_table_privilege('"PracticeEvent"','DELETE') as mutable`,
  ).toEqual([{ mutable: false }]);
  // Move the clock only in this test worker. PostgreSQL stores actual civil labels.
  await app
    .post("/api/auth/profile")
    .set("Origin", "http://127.0.0.1:5173")
    .set("Cookie", b)
    .send({ name: "Test", timeZone: "Asia/Kolkata" })
    .expect(200);
  const midnight = new Date();
  midnight.setUTCDate(midnight.getUTCDate() + 1);
  midnight.setUTCHours(18, 30, 0, 0);
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(midnight.getTime() - 1000);
    const start = await get(b);
    const first = (
      await send({ ...attempt, state: "Needs Revision" }, start, b).expect(200)
    ).body;
    const second = (
      await send(
        { ...attempt, id: future, state: "Needs Revision" },
        first,
        b,
      ).expect(200)
    ).body;
    vi.setSystemTime(midnight.getTime() + 1000);
    await send(review, second, b).expect(409);
    const next = await get(b);
    expect(next.today).toBe(plus(start.today));
    const limited = (
      await send(
        { type: "settings", daily: 1, intervals: [1, 3, 7, 14, 30] },
        next,
        b,
      ).expect(200)
    ).body;
    const result = (
      await send({ ...review, rating: "Again" }, limited, b).expect(200)
    ).body;
    await send({ ...review, id: future }, result, b).expect(400);
    const persisted = await get(b);
    expect(
      persisted.items.find((i: { id: string }) => i.id === future).due,
    ).toBe(start.today);
    expect(persisted.items.find((i: { id: string }) => i.id === id).due).toBe(
      plus(next.today),
    );
  } finally {
    vi.useRealTimers();
  }
  expect(await readCatalog()).toEqual(snapshot());
}
