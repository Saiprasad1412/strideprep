import { challenge } from "./challenge.js";
import { Router, json, type Response } from "express";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";

const random = () => randomBytes(32).toString("hex");
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
let running = 0;
async function derive(password: string, salt: string) {
  if (running >= 3) throw Error("Busy");
  running++;
  try {
    return await new Promise<Buffer>((resolve, reject) =>
      scrypt(
        password,
        salt,
        64,
        { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
        (err, key) => (err ? reject(err) : resolve(key)),
      ),
    );
  } finally {
    running--;
  }
}
export async function hashPassword(password: string) {
  const salt = random();
  return salt + ":" + (await derive(password, salt)).toString("hex");
}
const dummy = random() + ":" + random() + random();
export async function verify(password: string, stored = dummy) {
  const [salt, key] = stored.split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(key, "hex"));
}
const email = z.string().trim().toLowerCase().max(254).email();
const name = z
  .string()
  .trim()
  .min(1)
  .max(70)
  .regex(/^[^\p{Cc}]+$/u);
const password = z
  .string()
  .min(12)
  .max(128)
  .refine((v) => v.trim().length >= 12);
const zone = z
  .string()
  .max(80)
  .refine((v) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: v });
      return true;
    } catch {
      return false;
    }
  });
const token = z.string().regex(/^[a-f0-9]{64}$/);
const credentials = z.object({ email, password }).strict();
const schemas = {
  register: credentials.extend({ name }),
  login: credentials,
  forgot: z.object({ email }).strict(),
  reset: z.object({ token, password }).strict(),
  profile: z.object({ name, timeZone: zone }).strict(),
  password: z.object({ currentPassword: password, password }).strict(),
  logout: z.object({}).strict(),
  revoke: z.object({}).strict(),
};
const select = {
  name: true,
  email: true,
  preferences: { select: { timeZone: true } },
} as const;
const ttl = 7 * 86400000;
type Tx = Prisma.TransactionClient;
async function lock(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id=${id} FOR UPDATE`;
}
export type Delivery = (email: string, token: string) => Promise<void>;
export function auth(db: PrismaClient, deliver?: Delivery) {
  const router = Router();
  const secure = process.env.NODE_ENV === "production";
  const origin =
    process.env.APP_ORIGIN || (secure ? "" : "http://127.0.0.1:5173");
  if (secure && !origin.startsWith("https://"))
    throw Error("HTTPS APP_ORIGIN required");
  const cookie = secure ? "__Host-stride" : "stride";
  const options = {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
  };
  const hits = new Map<string, number>();
  let until = 0;
  router.use(
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      const value = req.headers.cookie
        ?.split(/;\s*/)
        .find((v) => v.startsWith(cookie + "="))
        ?.slice(cookie.length + 1);
      res.locals.hash = digest(value || "");
      if (["GET", "HEAD"].includes(req.method)) return next();
      if (req.headers.origin !== origin || !req.is("application/json"))
        return res
          .status(403)
          .json({ error: "Use the original site to continue." });
      if (Date.now() >= until) {
        hits.clear();
        until = Date.now() + 600000;
      }
      const path = req.path.toLowerCase().replace(/\/$/, "");
      if (path.includes("%")) return res.sendStatus(400);
      const count = (key: string) => {
        const n = (hits.get(key) || 0) + 1;
        hits.set(key, n);
        return n;
      };
      if (
        (path === "/challenge/interviews"
          ? count(req.ip + path) > 900
          : count(String(req.ip)) > 60) ||
        (["/login", "/register", "/forgot", "/reset", "/password"].includes(
          path,
        ) &&
          count(req.ip + path) > 10)
      )
        return res
          .status(429)
          .json({ error: "Too many requests. Try again in 10 minutes." });
      next();
    },
    json({ limit: "20kb" }),
  );
  const active = (res: Response) => ({
    hash: res.locals.hash as string,
    expiresAt: { gt: new Date() },
  });
  router.use("/challenge", challenge(db));
  router.get("/session", async (_, res) => {
    const session = await db.session.findFirst({
      where: active(res),
      select: { user: { select } },
    });
    res.json({ user: session?.user ?? null, recovery: !!deliver });
  });
  router.post("/:action", async (req, res) => {
    const action = req.params.action;
    const schema = Object.hasOwn(schemas, action)
      ? schemas[action as keyof typeof schemas]
      : null;
    if (!schema) return res.sendStatus(404);
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({ error: "Check the fields. Passwords need 12–128 characters." });
    const invalid = () =>
      res
        .status(401)
        .json({ error: "Check your email and password or sign in again." });
    const clear = () => res.clearCookie(cookie, options).json({ user: null });
    const { email, password, name, timeZone, token, currentPassword } =
      parsed.data as Record<string, string>;
    if (action === "logout") {
      await db.session.deleteMany({ where: { hash: res.locals.hash } });
      return clear();
    }
    if (action === "register" || action === "login") {
      const raw = random();
      const session = {
        hash: digest(raw),
        expiresAt: new Date(Date.now() + ttl),
      };
      let user;
      if (action === "register") {
        try {
          user = await db.user.create({
            data: {
              email,
              name,
              passwordHash: await hashPassword(password),
              preferences: { create: {} },
              sessions: { create: session },
            },
            select,
          });
        } catch (err) {
          if (
            err instanceof Prisma.PrismaClientKnownRequestError &&
            err.code === "P2002"
          )
            return res
              .status(409)
              .json({ error: "Unable to register. Try signing in." });
          throw err;
        }
      } else {
        const found = await db.user.findUnique({ where: { email } });
        if (!(await verify(password, found?.passwordHash)) || !found)
          return invalid();
        user = await db.$transaction(async (tx) => {
          await lock(tx, found.id);
          const user = await tx.user.findFirst({
            where: { id: found.id, passwordHash: found.passwordHash },
            select,
          });
          if (user)
            await tx.session.create({ data: { ...session, userId: found.id } });
          return user;
        });
        if (!user) return invalid();
      }
      return res
        .cookie(cookie, raw, { ...options, maxAge: ttl })
        .json({ user });
    }
    if (action === "forgot") {
      if (!deliver)
        return res.json({
          message: "Email recovery is disabled here. No email was sent.",
        });
      const found = await db.user.findUnique({ where: { email } });
      if (found) {
        const raw = random();
        await db.$transaction(async (tx) => {
          await lock(tx, found.id);
          await tx.resetToken.deleteMany({ where: { userId: found.id } });
          await tx.resetToken.create({
            data: {
              userId: found.id,
              hash: digest(raw),
              expiresAt: new Date(Date.now() + 900000),
            },
          });
        });
        await deliver(email, raw).catch(() => {});
      }
      return res.json({
        message: "If eligible, check your inbox for a reset code.",
      });
    }
    const reset = action === "reset";
    const identity = reset
      ? await db.resetToken.findFirst({
          where: { hash: digest(token), expiresAt: { gt: new Date() } },
        })
      : await db.session.findFirst({ where: active(res) });
    const expired = () =>
      res.status(400).json({ error: "Invalid or expired reset code." });
    if (!identity) return reset ? expired() : invalid();
    const id = identity.userId;
    const change = action === "password";
    if (
      change &&
      !(await verify(
        currentPassword,
        (await db.user.findUniqueOrThrow({ where: { id } })).passwordHash,
      ))
    )
      return invalid();
    const passwordHash =
      reset || change ? await hashPassword(password) : undefined;
    const result = await db.$transaction(async (tx) => {
      await lock(tx, id);
      if (reset) {
        if (
          !(
            await tx.resetToken.deleteMany({
              where: {
                hash: digest(token),
                userId: id,
                expiresAt: { gt: new Date() },
              },
            })
          ).count
        )
          return null;
      } else if (!(await tx.session.findFirst({ where: active(res) })))
        return null;
      if (action === "profile")
        return tx.user.update({
          where: { id },
          data: { name, preferences: { update: { timeZone } } },
          select,
        });
      if (passwordHash) {
        await tx.user.update({ where: { id }, data: { passwordHash } });
        await tx.resetToken.deleteMany({ where: { userId: id } });
      }
      await tx.session.deleteMany({ where: { userId: id } });
      return true;
    });
    if (!result) return reset ? expired() : invalid();
    return result === true ? clear() : res.json({ user: result });
  });
  router.use(((err, _req, res, _next) => {
    const bad =
      err.type === "entity.parse.failed" || err.type === "entity.too.large";
    res.status(bad ? 400 : 503).json({
      error: bad
        ? "Invalid request."
        : "Account service unavailable. Try again.",
    });
  }) satisfies import("express").ErrorRequestHandler);
  return router;
}
