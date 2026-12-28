import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { Invalid, plus } from "./calendar.js";
import { snapshot, version } from "./data.js";

type Tx = Prisma.TransactionClient;
const questions = new Map(snapshot().questions.map((q) => [q.id, q]));
const id = z.string().min(1).max(80);
const content = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !v.includes("\0"));
const rating = z.enum(["Again", "Hard", "Good", "Easy"]);
const command = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("details"),
      id,
      notes: content(2000),
      mistake: content(1000),
      bookmark: z.boolean(),
    })
    .strict(),
  z
    .object({
      type: z.literal("attempt"),
      id,
      state: z.enum(["Not Started", "In Progress", "Solved", "Needs Revision"]),
      confidence: z.number().int().min(1).max(5),
    })
    .strict(),
  z
    .object({
      type: z.literal("card"),
      id: z.string().uuid().optional(),
      prompt: content(400).refine(Boolean),
      answer: content(2000).refine(Boolean),
    })
    .strict(),
  z.object({ type: z.literal("review"), id, rating }).strict(),
  z
    .object({
      type: z.literal("settings"),
      daily: z.number().int().min(1).max(50),
      intervals: z
        .array(z.number().int().min(1).max(365))
        .length(5)
        .refine((a) => a.every((v, i) => !i || v > a[i - 1])),
    })
    .strict(),
]);
export const practiceBody = z
  .object({
    token: z.string().length(64),
    revision: z.number().int().nonnegative(),
    action: command,
  })
  .strict();
type Action = z.infer<typeof command>;
const label = (d: Date) => d.toISOString().slice(0, 10);
export function advance(
  stage: number,
  r: z.infer<typeof rating>,
  today: string,
  intervals: number[],
) {
  const next =
    r === "Again"
      ? -1
      : r === "Hard"
        ? Math.max(0, stage - 1)
        : Math.min(4, stage + (r === "Easy" ? 2 : 1));
  return {
    stage: next,
    due: new Date(plus(today, next < 0 ? 1 : intervals[next])),
  };
}
export async function practice(
  tx: Tx,
  userId: string,
  today: string,
  now: Date,
  token: () => string,
  eligible: string[],
  complete: (id: string) => Promise<void>,
  input?: z.infer<typeof practiceBody>,
  scheduledId?: string,
) {
  const saved = await tx.reviewSettings.findUnique({ where: { userId } });
  let { revision, daily, intervals } = saved ?? {
    revision: 0,
    daily: 10,
    intervals: [1, 3, 7, 14, 30],
  };
  if (input && (input.revision !== revision || input.token !== token()))
    return {
      status: 409,
      error: "Your practice, date or schedule changed. Reload before saving.",
    };
  const day = new Date(today);
  let used = await tx.practiceEvent.count({
    where: { userId, day, rating: { not: null } },
  });
  const a:
    | Action
    | { type: "attempt"; state: "Solved"; id: string; confidence: null }
    | undefined = scheduledId
    ? { type: "attempt", state: "Solved", id: scheduledId, confidence: null }
    : input?.action;
  if (a) {
    revision++;
    if (a.type === "settings") {
      daily = a.daily;
      intervals = a.intervals;
    } else {
      const id = a.id ?? randomUUID();
      const where = { userId_id: { userId, id } };
      const old = await tx.practiceItem.findUnique({ where });
      const question = questions.has(id);
      if (
        a.type === "card"
          ? a.id && !old?.prompt
          : a.type === "review"
            ? !old
            : !question
      )
        throw new Invalid("Unknown practice item.");
      let data: Prisma.PracticeItemUncheckedUpdateInput = {};
      if (a.type === "details")
        data = { notes: a.notes, mistake: a.mistake, bookmark: a.bookmark };
      if (a.type === "card")
        data = {
          prompt: a.prompt,
          answer: a.answer,
          ...(!old ? { due: day } : {}),
        };
      if (a.type === "attempt") {
        const confidence = scheduledId
          ? (old?.confidence ?? null)
          : a.confidence;
        const due =
          a.state === "Needs Revision"
            ? day
            : (old?.due ??
              (a.state === "Solved"
                ? new Date(plus(today, intervals[0]))
                : null));
        data = {
          state: a.state,
          confidence,
          due,
          stage:
            a.state === "Needs Revision"
              ? -1
              : old?.due
                ? old.stage
                : due
                  ? 0
                  : -1,
        };
        if (!scheduledId && a.state === "Solved" && eligible.includes(id))
          await complete(id);
      }
      if (a.type === "review") {
        if (!old?.due || label(old.due) > today || used >= daily)
          throw new Invalid(
            "Review is not due or your daily limit is reached.",
          );
        used++;
        data = advance(old.stage, a.rating, today, intervals);
      }
      if (!old)
        await tx.practiceItem.create({
          data: {
            userId,
            id,
            ...(question
              ? { questionId: id, version }
              : a.type === "card"
                ? { prompt: a.prompt, answer: a.answer }
                : {}),
          },
        });
      await tx.practiceItem.update({ where, data });
      if (a.type === "attempt" || a.type === "review")
        await tx.practiceEvent.create({
          data: {
            userId,
            itemId: id,
            revision,
            day,
            at: now,
            nextDue: data.due as Date | null,
            ...(a.type === "review"
              ? { rating: a.rating }
              : {
                  state: a.state,
                  confidence: data.confidence as number | null,
                }),
          },
        });
    }
    const data = { revision, daily, intervals };
    if (saved) await tx.reviewSettings.update({ where: { userId }, data });
    else await tx.reviewSettings.create({ data: { userId, ...data } });
  }
  if (scheduledId) return { status: 200 };
  const rows = await tx.practiceItem.findMany({
    where: { userId },
    orderBy: { id: "asc" },
    include: {
      events: {
        orderBy: { revision: "desc" },
        select: {
          revision: true,
          at: true,
          day: true,
          state: true,
          rating: true,
          confidence: true,
          nextDue: true,
        },
      },
    },
  });
  const items = rows.map(({ userId, version, due, ...row }) => ({
    ...row,
    due: due && label(due),
  }));
  const weak = new Map<string, number>();
  for (const item of items) {
    const q = questions.get(item.id);
    if (!q) continue;
    const last = item.events.find((e) => e.state || e.rating);
    if (
      last &&
      label(last.day) <= today &&
      label(last.day) >= plus(today, -29) &&
      (last.rating
        ? ["Again", "Hard"].includes(last.rating)
        : last.state === "Needs Revision" || (last.confidence ?? 5) <= 2)
    ) {
      const topic = q.subject + " · " + q.concept;
      weak.set(topic, (weak.get(topic) ?? 0) + 1);
    }
  }
  return {
    status: 200,
    revision,
    token: token(),
    today,
    items,
    daily,
    intervals,
    used,
    eligible,
    weak: [...weak].sort((a, b) => b[1] - a[1]),
    week: Array.from({ length: 7 }, (_, i) => plus(today, i)),
  };
}
