import { interviewChecks } from "./interviewChecks.js";
import { practiceChecks } from "./practiceChecks.js";
import { challengeChecks } from "./challengeChecks.js";
import { test, expect, afterAll } from "vitest";
import request from "supertest";
import { randomUUID, createHash } from "node:crypto";
import { hashPassword, verify } from "./auth.js";
import { createApp } from "./app.js";
import { db, local, snapshot } from "./data.js";
import dotenv from "dotenv";
import { readFileSync } from "node:fs";

const password = "synthetic passphrase";
const email = randomUUID() + "@example.invalid";
const second = randomUUID() + "@example.invalid";
const account = { name: " Test ", email, password };
const origin = "http://127.0.0.1:5173";
let token = "";
const app = request(
  createApp(
    async () => snapshot(),
    async (_, code) => {
      token = code;
    },
  ),
);
const post = (path: string, data: object, cookie = "") =>
  app
    .post("/api/auth/" + path)
    .set("Origin", origin)
    .set("Cookie", cookie)
    .send(data);
const session = (cookie: string) =>
  app.get("/api/auth/session").set("Cookie", cookie);
const cookie = (r: request.Response) => r.get("Set-Cookie")![0].split(";")[0];
test("salted scrypt", async () => {
  const a = await hashPassword(password);
  expect(a).not.toBe(await hashPassword(password));
  expect(await verify(password, a)).toBe(true);
  expect(await verify("wrong", a)).toBe(false);
}, 20000);
test.skipIf(!process.env.DATABASE_URL)(
  "origin, validation, throttling",
  async () => {
    await app.post("/api/auth/register").send(account).expect(403);
    await app
      .post("/api/auth/logout")
      .set("Origin", "https://example.invalid")
      .send({})
      .expect(403);
    await post("profile", { name: "Test", timeZone: "UTC" }).expect(401);
    await post("register", { ...account, password: "weak" }).expect(400);
    await post("register", { ...account, email: "bad" }).expect(400);
    await post("login", { email, password }).expect(401);
    const offline = request(createApp(async () => snapshot()));
    for (let i = 0; i < 11; i++) {
      const r = await offline
        .post("/api/auth/forgot")
        .set("Origin", origin)
        .send({ email })
        .expect(i === 10 ? 429 : 200);
      if (!i) expect(r.body.message).toContain("disabled");
    }
  },
  15000,
);
test.skipIf(!process.env.DATABASE_URL)(
  "runtime privileges, isolation, expiry, logout, password rotation and single-use reset",
  async () => {
    const owner = local(
      dotenv.parse(readFileSync(".local/owner.env")).DATABASE_URL,
    );
    try {
      expect(
        await db.$queryRaw`select current_user='strideprep_runtime' and not has_table_privilege('"Question"','UPDATE') and not has_table_privilege('"User"','DELETE') and not has_schema_privilege('public','CREATE') as restricted`,
      ).toEqual([{ restricted: true }]);
      const reg = await post("register", {
        ...account,
        email: " " + email.toUpperCase() + " ",
      }).expect(200);
      expect(reg.body.user).toEqual({
        name: "Test",
        email,
        preferences: { timeZone: "UTC" },
      });
      expect(reg.get("Set-Cookie")![0]).toMatch(/HttpOnly.*SameSite=Lax/);
      const a = cookie(reg);
      const b = cookie(
        await post("register", { ...account, email: second }).expect(200),
      );
      await challengeChecks(a, b);
      await practiceChecks(a, b);
      await interviewChecks(a, b);
      const profile = { name: "Changed", timeZone: "Asia/Kolkata" };
      await post(
        "profile",
        {
          ...profile,
          userId: (
            await db.user.findUniqueOrThrow({ where: { email: second } })
          ).id,
        },
        a,
      ).expect(400);
      await post("profile", profile, a).expect(200);
      expect((await session(a)).body.user.preferences.timeZone).toBe(
        profile.timeZone,
      );
      expect((await session(b)).body.user.name).toBe("Test");
      const login = async (pass = password) =>
        cookie(await post("login", { email, password: pass }).expect(200));
      const old = await login();
      expect((await post("logout", {}, old)).get("Set-Cookie")![0]).toContain(
        "1970",
      );
      const gone = async (c: string) =>
        expect((await session(c)).body.user).toBeNull();
      await gone(old);
      const device = await login();
      await post(
        "password",
        { currentPassword: password, password: password + "2" },
        a,
      ).expect(200);
      await gone(a);
      await gone(device);
      await post("login", { email, password }).expect(401);
      const next = await login(password + "2");
      const reply = await post("forgot", { email }).expect(200);
      expect(
        (await post("forgot", { email: "missing@example.invalid" })).body,
      ).toEqual(reply.body);
      const hash = (s: string) => createHash("sha256").update(s).digest("hex");
      expect(await db.resetToken.count({ where: { hash: hash(token) } })).toBe(
        1,
      );
      await owner.resetToken.update({
        where: { hash: hash(token) },
        data: { expiresAt: new Date(0) },
      });
      await post("reset", { token, password }).expect(400);
      await post("forgot", { email });
      expect(
        (
          await Promise.all(
            [1, 2].map(() => post("reset", { token, password })),
          )
        )
          .map((r) => r.status)
          .sort(),
      ).toEqual([200, 400]);
      await post("reset", { token, password }).expect(400);
      await gone(next);
      const last = await login();
      await post("revoke", {}, last).expect(200);
      await gone(last);
      expect((await session(b)).body.user.email).toBe(second);
      await owner.session.update({
        where: { hash: hash(b.split("=")[1]) },
        data: { expiresAt: new Date(0) },
      });
      await gone(b);
    } finally {
      await owner.user.deleteMany({
        where: { email: { in: [email, second] } },
      });
      await owner.$disconnect();
    }
  },
  60000,
);
afterAll(() => db.$disconnect());
