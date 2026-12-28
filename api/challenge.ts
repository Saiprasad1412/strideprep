import { Router } from "express";
import { randomBytes, createHmac } from "node:crypto";
import { z } from "zod";
import type { PrismaClient } from "@prisma/client";
import { snapshot, version } from "./data.js";
import {
  change,
  calendar,
  apply,
  localDay,
  Invalid,
  type Plan,
  type Done,
} from "./calendar.js";

const key = randomBytes(32);
const template = snapshot().days;
const body = z
  .object({
    revision: z.number().int().nonnegative(),
    action: change,
    token: z.string().length(64).optional(),
  })
  .strict();
export function challenge(db: PrismaClient) {
  const router = Router({ strict: true, caseSensitive: true });
  router.all(["/", "/preview", "/confirm", "/complete"], async (req, res) => {
    const read = req.path === "/" && req.method === "GET";
    const parsed = body.safeParse(req.body);
    if (
      Object.keys(req.query).length ||
      (!read && (req.method !== "POST" || req.path === "/" || !parsed.success))
    )
      return res.status(400).json({ error: "Check your request." });
    const input = read ? undefined : parsed.data;
    try {
      const result = await db.$transaction(async (tx) => {
        const hash = res.locals.hash as string;
        const session = await tx.session.findUnique({ where: { hash } });
        if (!session) return { status: 401, error: "Sign in first." };
        const { userId } = session;
        await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR UPDATE`;
        const now = new Date();
        if (
          !(await tx.session.findFirst({
            where: { hash, userId, expiresAt: { gt: now } },
          }))
        )
          return { status: 401, error: "Sign in again." };
        const { timeZone } = await tx.preferences.findUniqueOrThrow({
          where: { userId },
        });
        const today = localDay(timeZone, now);
        const last = await tx.challengeRevision.findFirst({
          where: { userId },
          orderBy: { revision: "desc" },
        });
        let revision = last?.revision ?? 0;
        let plan = last?.plan as Plan | null;
        let done: Done = {};
        if (plan)
          for (const c of await tx.completion.findMany({
            where: { userId, run: plan.run },
          })) {
            done[c.questionId] = {
              assigned: c.assigned.toISOString().slice(0, 10),
              completedAt: c.completedAt.toISOString(),
            };
          }
        const progressToken = () =>
          createHmac("sha256", key)
            .update(JSON.stringify([userId, revision, timeZone, today]))
            .digest("hex");
        let token: string | undefined;
        if (input) {
          const { action } = input;
          const conflict = {
            status: 409,
            error: "Schedule changed. Reload and review again.",
          };
          if (
            input.revision !== revision ||
            (action.type === "complete" && input.token !== progressToken())
          )
            return conflict;
          if (req.path === "/preview" && input.token)
            throw new Invalid("Invalid preview.");
          if ((req.path === "/complete") !== (action.type === "complete"))
            throw new Invalid("Use the correct action.");
          const signature = createHmac("sha256", key)
            .update(JSON.stringify([userId, revision, timeZone, today, action]))
            .digest("hex");
          if (
            action.type !== "complete" &&
            req.path !== "/preview" &&
            signature !== input.token
          )
            return conflict;
          const next = apply(
            plan,
            done,
            action,
            today,
            revision + 1,
            template,
            now,
          );
          plan = next.plan;
          done = next.done;
          if (req.path === "/preview") token = signature;
          else {
            await tx.challengeRevision.create({
              data: { userId, revision: ++revision, plan, action },
            });
            if (action.type === "complete")
              await tx.completion.create({
                data: {
                  userId,
                  run: plan.run,
                  version,
                  questionId: action.id,
                  assigned: new Date(done[action.id].assigned + "T00:00:00Z"),
                  completedAt: now,
                },
              });
          }
        }
        return {
          status: 200,
          progressToken: progressToken(),
          today,
          timeZone,
          revision,
          token,
          schedule: plan ? calendar(plan, done, today, template) : null,
        };
      });
      return res.status(result.status).json(result);
    } catch (e) {
      if (e instanceof Invalid)
        return res.status(400).json({ error: e.message });
      throw e;
    }
  });
  return router;
}
