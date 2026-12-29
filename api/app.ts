import { auth, type Delivery } from "./auth.js";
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
      .regex(/^(?:[1-9]|[1-8][0-9]|90)$/)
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
    const parsed = query.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Expected an optional day from 1 to 90" });
      return;
    }
    const catalog = await load();
    if (!parsed.data.day) {
      res.json(catalog);
      return;
    }
    const day = catalog.days.find((d) => d.day === Number(parsed.data.day));
    if (!day) throw Error("Missing day");
    const byId = new Map(catalog.questions.map((q) => [q.id, q]));
    res.json({
      version: catalog.version,
      days: [day],
      questions: day.ids.map((id) => byId.get(id)),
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
