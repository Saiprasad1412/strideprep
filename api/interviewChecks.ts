import { randomUUID } from "node:crypto";
import { expect, vi } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { snapshot } from "./data.js";
export async function interviewChecks(a: string, b: string) {
  const app = request(createApp(async () => snapshot()));
  const base = "/api/auth/challenge",
    path = base + "/interviews";
  const get = async (cookie = a, url = path) =>
    (await app.get(url).set("Cookie", cookie).expect(200)).body;
  const initial = await get(),
    other = await get(b);
  const send = (action: object, cookie = a, token = initial.token) =>
    app
      .post(path)
      .set("Origin", "http://127.0.0.1:5173")
      .set("Cookie", cookie)
      .send({ action, token });
  await app.get(path).expect(401);
  await app.post(path).set("Cookie", a).send({}).expect(403);
  const schedule = (await get(a, base)).schedule;
  expect(schedule.sundays.length).toBeGreaterThan(0);
  expect(initial.reservations).toEqual(
    schedule.sundays.map((date: string, i: number) => ({
      date,
      key: "v1-" + (1 + (i % 14)),
    })),
  );
  const lesson = { type: "lesson", lesson: initial.lessons[0].id };
  await send(lesson, b).expect(409);
  await send({ ...lesson, lesson: "unknown" }).expect(400);
  await Promise.all([send(lesson).expect(200), send(lesson).expect(200)]);
  expect((await get()).lessons[0].done).toBe(true);
  expect((await get(b)).lessons[0].done).toBe(false);
  const start = { type: "start", request: randomUUID(), key: "v1-2" };
  const attempts = await Promise.all([
    send(start).expect(200),
    send(start).expect(200),
  ]);
  const { id, questions } = attempts[0].body.attempt;
  expect(attempts[1].body.attempt.id).toBe(id);
  expect(questions[0]).not.toHaveProperty("why");
  expect(questions[0]).not.toHaveProperty("allowed");
  await send({ ...start, request: randomUUID() }).expect(409);
  const save = { type: "save", id, index: 0, response: "2", revision: 0 };
  const submit = { type: "submit", id, revision: 2 };
  const rate = { type: "rate", id, index: 1, rating: "Partial" };
  const result = { type: "result", id };
  for (const action of [save, submit, rate, result])
    await send(action, b, other.token).expect(400);
  await send(rate).expect(409);
  await send({ ...save, index: 5 }).expect(400);
  await send({ ...save, response: "a".repeat(2001) }).expect(400);
  await send(save).expect(200);
  await send(save).expect(200);
  await send({ ...save, response: "3" }).expect(409);
  const text = 'throw Error("plain text")';
  await send({ ...save, index: 1, revision: 1, response: text }).expect(200);
  expect((await get()).attempt.questions[1].response).toBe(text);
  await send({ ...submit, revision: 1 }).expect(409);
  await Promise.all([send(submit).expect(200), send(submit).expect(200)]);
  await send(save).expect(409);
  await send({ ...rate, index: 0 }).expect(409);
  await send(rate).expect(200);
  await send(rate).expect(200);
  await send({ ...rate, rating: "Clear" }).expect(409);
  const saved = (await send(result).expect(200)).body;
  expect(saved.history).toMatchObject([
    { total: 1, correct: 1, ratings: ["Partial"], expired: false },
  ]);
  expect(saved.attempt.questions[1]).toMatchObject({
    response: text,
    hit: null,
    rating: "Partial",
  });
  const practice = base + "/practice";
  const card = "mock-v1-2-1";
  const before = await get(a, practice);
  const queue = (
    await app
      .post(practice)
      .set("Origin", "http://127.0.0.1:5173")
      .set("Cookie", a)
      .send({
        token: before.token,
        revision: before.revision,
        action: { type: "settings", daily: 10, intervals: before.intervals },
      })
      .expect(200)
  ).body;
  expect(queue.items).toContainEqual(
    expect.objectContaining({ id: card, due: initial.today }),
  );
  await app
    .post(practice)
    .set("Origin", "http://127.0.0.1:5173")
    .set("Cookie", a)
    .send({
      revision: queue.revision,
      token: queue.token,
      action: { type: "review", id: card, rating: "Good" },
    })
    .expect(200);
  expect((await send(result).expect(200)).body.reviews).toMatchObject([
    { id: card, rating: "Good" },
  ]);
  const retry = (await send({ ...start, request: randomUUID() }).expect(200))
    .body.attempt;
  expect(retry.id).not.toBe(id);
  await send({ ...save, id: retry.id, index: 1, response: text }).expect(200);
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date(retry.deadline));
    const late = (
      await send({ ...save, id: retry.id, revision: 1 }).expect(200)
    ).body;
    expect(late.history[0]).toMatchObject({
      correct: 0,
      total: 1,
      expired: true,
      submitted: retry.deadline,
    });
    expect(late.attempt.questions[0].response).toBe("");
    await send({ ...rate, id: retry.id }).expect(200);
    expect((await get(a, practice)).items).toContainEqual(
      expect.objectContaining({ id: card, due: late.today }),
    );
  } finally {
    vi.useRealTimers();
  }
  expect((await send(result)).body.attempt).toEqual(saved.attempt);
  const url = base + "/analytics";
  await app.get(url).expect(401);
  const first = (await get(a, url)).analytics,
    second = (await get(b, url)).analytics;
  expect(first).toMatchObject({ mocks: 2, correct: 1, total: 2 });
  expect(first.ratings[1].count).toBe(2);
  expect(first.subjects).toHaveLength(7);
  expect(first.subjects[0].done).toBe(1);
  expect(first.reviewed).toBeGreaterThan(0);
  expect(second).toMatchObject({ mocks: 0, correct: 0, total: 0 });
  expect(second.subjects[0].done).toBe(0);
  expect((await get(b)).history).toEqual([]);
  expect(
    (await get(b, practice)).items.some((i: { id: string }) =>
      i.id.startsWith("mock-"),
    ),
  ).toBe(false);
}
