import dotenv from "dotenv";
import { local } from "./data.js";
import { readFileSync } from "node:fs";
import { test, expect, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { snapshot, seed, db, readCatalog } from "./data.js";
const expected = snapshot();
const app = request(createApp(async () => expected));
test("health and public catalog", async () => {
  await app.get("/api/health").expect(200, { status: "ok" });
  await app.get("/api/catalog").expect(200, expected);
  for (const day of expected.days) {
    const { body } = await app.get("/api/catalog?day=" + day.day).expect(200);
    expect(body.days).toEqual([day]);
    expect(body.questions.map((q: { id: string }) => q.id)).toEqual(day.ids);
  }
});
test("strict query validation and sanitized failures", async () => {
  for (const query of [
    "day=0",
    "day=91",
    "day=1&day=2",
    "day=1x",
    "extra=true",
    "day[]=1",
  ])
    await app.get("/api/catalog?" + query).expect(400);
  await request(
    createApp(async () => {
      throw Error("private");
    }),
  )
    .get("/api/catalog")
    .expect(503, { error: "Catalog unavailable" });
});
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
    await request(createApp(readCatalog))
      .get("/api/catalog")
      .expect(200, expected);
  },
  30000,
);
afterAll(async () => {
  await db.$disconnect();
});
