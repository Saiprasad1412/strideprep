import { auth, type Delivery } from "./auth.js";
import { db } from "./data.js";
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
  app.use(helmet());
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
  app.use((_, res) => {
    res.status(404).json({ error: "Not found" });
  });
  const error: ErrorRequestHandler = (_err, _req, res, _next) => {
    res.status(503).json({ error: "Catalog unavailable" });
  };
  app.use(error);
  return app;
}
