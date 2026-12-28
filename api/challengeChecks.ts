import { expect } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { snapshot } from "./data.js";
import { plus } from "./calendar.js";
// Reuse the two synthetic sessions and teardown in auth.test.
export async function challengeChecks(a: string, b: string) {
  const app = request(createApp(async () => snapshot()));
  const root = "/api/auth/challenge";
  const get = async (cookie = a) =>
    (await app.get(root).set("Cookie", cookie).expect(200)).body;
  const send = (path: string, data: object, cookie = a) =>
    app
      .post(root + "/" + path)
      .set("Origin", "http://127.0.0.1:5173")
      .set("Cookie", cookie)
      .send(data);
  const { today } = await get();
  await app.get(root).expect(401);
  await app
    .post(root + "/preview")
    .send({})
    .expect(403);
  let revision = 0;
  const preview = async (action: object) => {
    const { body } = await send("preview", { revision, action }).expect(200);
    return { revision, action, token: body.token };
  };
  const save = async (action: object) => {
    const r = await send("confirm", await preview(action)).expect(200);
    revision++;
    return r.body.schedule;
  };
  const future = plus(today, 3);
  const start = await preview({ type: "start", date: future });
  await send("confirm", start, b).expect(409);
  await send("confirm", { ...start, userId: b }).expect(400);
  await send("confirm/", { revision, action: start.action }).expect(404);
  await send("confirm", { revision, action: start.action }).expect(409);
  await send("confirm", {
    ...start,
    action: { ...start.action, date: today },
  }).expect(409);
  const race = await Promise.all([
    send("confirm", start),
    send("confirm", start),
  ]);
  expect(race.map((r) => r.status).sort()).toEqual([200, 409]);
  revision++;
  expect((await get()).schedule.finish).toBe(plus(future, 89));
  await send("preview", {
    revision,
    action: { type: "restart", date: today },
  }).expect(400);
  const restart = { type: "restart", date: today, confirmation: "RESTART" };
  const v = await save(restart);
  const stale = await preview(restart);
  const skip = { type: "skip", date: today, reason: "Travel" };
  const old = await preview(skip);
  const complete = {
    token: (await get()).progressToken,
    revision,
    action: { type: "complete", id: v.days[0].tasks[0].id },
  };
  const races = await Promise.all([
    send("complete", complete),
    send("complete", complete),
  ]);
  expect(races.map((r) => r.status).sort()).toEqual([200, 409]);
  revision++;
  await send("confirm", old).expect(409);
  await send("confirm", stale).expect(409);
  const partial = await save(skip);
  expect(partial.days[0].tasks[0].completedAt).toBeTruthy();
  expect(partial.days[0].tasks[1].date).toBe(plus(today));
  const undo = await preview({ type: "undo" });
  const restored = await save({ type: "undo" });
  expect(restored.days[0].tasks[0]).toEqual(partial.days[0].tasks[0]);
  await send("confirm", undo).expect(409);
  await save({ type: "pause" });
  await save({ type: "resume" });
  await save({ type: "break", date: plus(today), end: plus(today, 2) });
  expect((await get()).schedule.finish).toBe(plus(today, 91));
  expect((await get(b)).schedule).toBeNull();
  expect((await save(restart)).days[0].tasks[0].completedAt).toBeNull();
}
