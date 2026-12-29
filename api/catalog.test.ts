import dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { test, expect, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { snapshot, seed, db, readCatalog, local } from "./data.js";
const expected = snapshot();
const app = request(createApp(async () => expected));
test("guest catalog is blocked without reading questions", async () => {
  await app.get("/api/health").expect(200, { status: "ok" });
  for (const path of [
    "/api/catalog",
    "/api/catalog?day=1",
    "/api/catalog?day=100",
  ])
    await app.get(path).expect(401).expect("Cache-Control", "no-store");
  await request(
    createApp(async () => {
      throw Error("Private");
    }),
  )
    .get("/api/catalog")
    .expect(401);
});
test.skipIf(!process.env.DATABASE_URL)(
  "catalog requires an authenticated account and confirmed personal plan",
  async () => {
    const owner = local(
      dotenv.parse(readFileSync(".local/owner.env")).DATABASE_URL,
    );
    const email = randomUUID() + "@example.invalid";
    const write = (path: string, data: object, cookie = "") =>
      app
        .post("/api/auth/" + path)
        .set("Origin", "http://127.0.0.1:5173")
        .set("Cookie", cookie)
        .send(data);
    try {
      const registered = await write("register", {
        name: "Catalog QA",
        email,
        password: randomUUID(),
      }).expect(200);
      const cookie = registered.get("Set-Cookie")![0].split(";")[0];
      const get = (path = "") =>
        app.get("/api/catalog" + path).set("Cookie", cookie);
      await get().expect(403);
      const { body: initial } = await app
        .get("/api/auth/challenge")
        .set("Cookie", cookie)
        .expect(200);
      await write(
        "challenge/preview",
        {
          revision: 0,
          action: { type: "start", date: initial.today, duration: 45 },
        },
        cookie,
      ).expect(400);
      const action = { type: "start", date: initial.today, duration: 30 };
      const { body: preview } = await write(
        "challenge/preview",
        { revision: 0, action },
        cookie,
      ).expect(200);
      await get().expect(403);
      await write(
        "challenge/confirm",
        { revision: 0, action, token: preview.token },
        cookie,
      ).expect(200);
      const { body } = await get().expect(200);
      expect(body.days).toHaveLength(30);
      expect(body.questions).toHaveLength(120);
      expect(body.planIds).toHaveLength(120);
      for (const day of body.days) {
        const result = await get("?day=" + day.day).expect(200);
        expect(result.body.questions.map((q: { id: string }) => q.id)).toEqual(
          day.ids,
        );
      }
      for (const q of [
        "day=0",
        "day=31",
        "day=101",
        "day=1&day=2",
        "day=1x",
        "extra=true",
        "day[]=1",
      ])
        await get("?" + q).expect(400);
      await write("logout", {}, cookie).expect(200);
      await get().expect(401);
    } finally {
      await owner.user.deleteMany({ where: { email } });
      await owner.$disconnect();
    }
  },
  30000,
);
test.skipIf(!process.env.DATABASE_URL)(
  "two seeds preserve the complete ordered snapshot",
  async () => {
    const owner = local(
      dotenv.parse(readFileSync(".local/owner.env")).DATABASE_URL,
    );
    try {
      for (let i = 0; i < 2; i++) {
        await seed(owner);
        expect(await readCatalog()).toEqual(expected);
      }
    } finally {
      await owner.$disconnect();
    }
  },
  30000,
);
afterAll(async () => {
  await db.$disconnect();
});
