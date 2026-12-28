import { analytics } from "./analytics.js";
import { interviews, interviewBody } from "./interviews.js";
import { practice, practiceBody } from "./practice.js";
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
  router.all(
    [
      "/",
      "/analytics",
      "/preview",
      "/confirm",
      "/complete",
      "/practice",
      "/interviews",
    ],
    async (req, res) => {
      const insights = req.path === "/analytics";
      if (insights && req.method !== "GET") return res.sendStatus(405);
      const interview = req.path === "/interviews";
      const personal = req.path === "/practice";
      const read =
        (insights || interview || personal || req.path === "/") &&
        req.method === "GET";
      const parsed = body.safeParse(req.body);
      if (
        Object.keys(req.query).length ||
        (!read &&
          (req.method !== "POST" ||
            req.path === "/" ||
            !(
              interview
                ? interviewBody.safeParse(req.body)
                : personal
                  ? practiceBody.safeParse(req.body)
                  : parsed
            ).success))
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
          const record = async (id: string) => {
            const action = { type: "complete" as const, id };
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
            await tx.challengeRevision.create({
              data: { userId, revision: ++revision, plan, action },
            });
            await tx.completion.create({
              data: {
                userId,
                run: plan.run,
                version,
                questionId: id,
                assigned: new Date(done[id].assigned),
                completedAt: now,
              },
            });
          };
          if (interview) {
            const schedule = plan
              ? calendar(plan, done, today, template)
              : null;
            return interviews(
              tx,
              userId,
              now,
              timeZone,
              today,
              schedule?.sundays ?? [],
              !!schedule &&
                !schedule.paused &&
                schedule.days.some((d) => d.date === today),
              createHmac("sha256", key)
                .update("interviews:" + userId)
                .digest("hex"),
              read ? undefined : interviewBody.parse(req.body),
            );
          }
          if (personal) {
            const eligible = () => {
              const current =
                plan && !plan.paused
                  ? calendar(plan, done, today, template).days.find((d) =>
                      d.tasks.some((t) => !t.completedAt),
                    )
                  : null;
              return current && current.date <= today
                ? current.tasks.filter((t) => !t.completedAt).map((t) => t.id)
                : [];
            };
            const result = await practice(
              tx,
              userId,
              today,
              now,
              progressToken,
              eligible(),
              record,
              read ? undefined : practiceBody.parse(req.body),
            );
            return { ...result, eligible: eligible(), timeZone };
          }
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
              .update(
                JSON.stringify([userId, revision, timeZone, today, action]),
              )
              .digest("hex");
            if (
              action.type !== "complete" &&
              req.path !== "/preview" &&
              signature !== input.token
            )
              return conflict;
            if (action.type === "complete") {
              await record(action.id);
              await practice(
                tx,
                userId,
                today,
                now,
                progressToken,
                [],
                record,
                undefined,
                action.id,
              );
            } else {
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
              else
                await tx.challengeRevision.create({
                  data: { userId, revision: ++revision, plan, action },
                });
            }
          }
          return {
            status: 200,
            analytics:
              insights || (input && req.path !== "/preview")
                ? await analytics(tx, userId, today, timeZone)
                : undefined,
            reviewCount: await tx.practiceItem.count({
              where: { userId, due: { lte: new Date(today) } },
            }),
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
    },
  );
  return router;
}
