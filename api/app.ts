import { auth, type Delivery } from "./auth.js";
import { createHash } from "node:crypto";
import { personalized } from "./duration.js";
import type { Plan } from "./calendar.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { db, root } from "./data.js";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { z } from "zod";
import type { Catalog } from "./data.js";
const query = z
  .object({
    day: z
      .string()
      .regex(/^(?:[1-9]|[1-9][0-9]|100)$/)
      .optional(),
  })
  .strict();
export function createApp(load: () => Promise<Catalog>, delivery?: Delivery) {
  const app = express();
  const production = process.env.NODE_ENV === "production";
  app.use(
    helmet(
      production
        ? {
            contentSecurityPolicy: {
              directives: {
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                connectSrc: ["'self'"],
                frameAncestors: ["'none'"],
              },
            },
          }
        : {},
    ),
  );
  app.use("/api/auth", auth(db, delivery));
  app.get("/api/health", (_, res) => {
    res.json({ status: "ok" });
  });
  app.get("/api/catalog", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const name = production ? "__Host-stride" : "stride";
    const raw = req.headers.cookie
      ?.split(/;\s*/)
      .find((v) => v.startsWith(name + "="))
      ?.slice(name.length + 1);
    if (!raw || !/^[a-f0-9]{64}$/.test(raw))
      return res.status(401).json({ error: "Sign in first." });
    const session = await db.session.findFirst({
      where: {
        hash: createHash("sha256").update(raw).digest("hex"),
        expiresAt: { gt: new Date() },
      },
    });
    if (!session) return res.status(401).json({ error: "Sign in first." });
    const last = await db.challengeRevision.findFirst({
      where: { userId: session.userId },
      orderBy: { revision: "desc" },
    });
    if (!last)
      return res.status(403).json({ error: "Create your study plan first." });
    const parsed = query.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Expected an optional day from 1 to 100" });
      return;
    }
    const catalog = { ...(await load()) };
    catalog.days = personalized(catalog.days, (last.plan as Plan).duration);
    const planIds = catalog.days.flatMap((d) => d.ids);
    // Keep saved review data from previous runs usable without adding it to the new plan.
    const saved = await db.practiceItem.findMany({
      where: { userId: session.userId, questionId: { not: null } },
      select: { questionId: true },
    });
    const allowed = new Set([...planIds, ...saved.map((x) => x.questionId)]);
    catalog.questions = catalog.questions.filter((q) => allowed.has(q.id));
    if (!parsed.data.day) {
      res.json({ ...catalog, planIds });
      return;
    }
    const day = catalog.days.find((d) => d.day === Number(parsed.data.day));
    if (!day) return res.status(400).json({ error: "Day outside your plan." });
    const byId = new Map(catalog.questions.map((q) => [q.id, q]));
    res.json({
      version: catalog.version,
      days: [day],
      questions: day.ids.map((id) => byId.get(id)),
      planIds: day.ids,
    });
  });
  if (production) {
    const { routes, labels } = JSON.parse(
      readFileSync(new URL("routes.json", root), "utf8"),
    );
    const pages = new Set(Object.keys({ ...routes, ...labels }));
    const dist = fileURLToPath(new URL("web/dist/", root));
    app.use("/api", (_, res) => {
      res.status(404).json({ error: "Not found" });
    });
    app.use(
      express.static(dist, {
        index: false,
        redirect: false,
        dotfiles: "ignore",
      }),
    );
    app.get(/.*/, (req, res, next) => {
      if (!req.accepts("html")) return next();
      const page = req.path.slice(1).replace(/\/+$/, "");
      res.set("Cache-Control", "no-store");
      res
        .status(pages.has(page) ? 200 : 404)
        .sendFile("index.html", { root: dist });
    });
  }
  app.use((_, res) => {
    res.status(404).json({ error: "Not found" });
  });
  const error: ErrorRequestHandler = (_err, _req, res, _next) => {
    res.status(503).json({ error: "Catalog unavailable" });
  };
  app.use(error);
  return app;
}
