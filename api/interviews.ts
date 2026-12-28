import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { bank, course, type Question } from "./bank.js";
import { Invalid, localDay } from "./calendar.js";
const id = z.string().uuid();
const index = z.number().int().min(0).max(20);
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("lesson"), lesson: z.string().max(20) }).strict(),
  z
    .object({ type: z.literal("start"), key: z.string().max(20), request: id })
    .strict(),
  z
    .object({
      type: z.literal("save"),
      id,
      index,
      revision: z.number().int().nonnegative().max(2147483646),
      response: z
        .string()
        .max(2000)
        .refine((v) => !v.includes("\0")),
    })
    .strict(),
  z
    .object({
      type: z.literal("submit"),
      id,
      revision: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      type: z.literal("rate"),
      id,
      index,
      rating: z.enum(["Again", "Partial", "Clear"]),
    })
    .strict(),
  z.object({ type: z.literal("result"), id }).strict(),
]);
export const interviewBody = z
  .object({ token: z.string().length(64), action })
  .strict();
export function correct(q: Question, v: string) {
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  return q.allowed.some((k) =>
    q.kind === "Number"
      ? /^[+]?\d+(?:\.0+)?$/.test(v.trim()) && Number(v) === Number(k)
      : norm(k) === norm(v),
  );
}
const catalog = bank.map(({ questions, ...set }) => ({
  ...set,
  count: questions.length,
  topics: [...new Set(questions.map((q) => q.topic))],
}));
const conflict = {
  status: 409,
  error: "This view changed. Reload to continue.",
};
export async function interviews(
  tx: Prisma.TransactionClient,
  userId: string,
  now: Date,
  timeZone: string,
  today: string,
  sundays: string[],
  studyDay: boolean,
  token: string,
  input?: z.infer<typeof interviewBody>,
) {
  if (input && input.token !== token) return conflict;
  const a = input?.action;
  const done = await tx.lessonDone.findMany({ where: { userId } });
  if (a?.type === "lesson") {
    const lesson = a.lesson;
    if (!course.some((l) => l.id === lesson))
      throw new Invalid("Unknown lesson.");
    if (!done.some((d) => d.lesson === lesson))
      done.push(
        await tx.lessonDone.create({ data: { userId, lesson, at: now } }),
      );
  }
  const attempts = await tx.mockAttempt.findMany({
    where: { userId },
    orderBy: { started: "desc" },
    include: { result: { include: { ratings: true } } },
  });
  let target = attempts.find((t) => !t.result);
  if (a?.type === "start") {
    if (!bank.some((s) => s.key === a.key)) throw new Invalid("Unknown set.");
    const prior = attempts.find((t) => t.request === a.request);
    if (prior && prior.setKey !== a.key) return conflict;
    if (prior) target = prior;
    else if (target && target.deadline > now) return conflict;
  }
  if (a && "id" in a) {
    target = attempts.find((t) => t.id === a.id);
    if (!target) throw new Invalid("Unknown attempt.");
  }
  const open = attempts.find((t) => !t.result);
  const load = async (
    attempt: (typeof attempts)[number],
    selected: boolean,
  ) => {
    const { id: attemptId, setKey, deadline } = attempt;
    const identity = { userId, attemptId };
    const set = bank.find((s) => s.key === setKey)!;
    const answers = await tx.mockAnswer.findMany({
      where: identity,
      orderBy: { revision: "asc" },
    });
    const drafts = set.questions.map(() => "");
    for (const r of answers) drafts[r.question] = r.response;
    let revision = answers.length;
    const expired = deadline <= now;
    const command = selected ? a : undefined;
    const review = async (q: Question, i: number) => {
      const id = "mock-" + setKey + "-" + i;
      const where = { userId_id: { userId, id } };
      const prior = await tx.practiceItem.findUnique({ where });
      if (prior) {
        if (prior.due && prior.due <= new Date(today)) return;
        await tx.practiceItem.update({
          where,
          data: { due: new Date(today), stage: -1 },
        });
      } else
        await tx.practiceItem.create({
          data: {
            userId,
            id,
            prompt: q.topic + " · " + q.prompt,
            answer: [q.allowed[0], q.why, q.rubric].filter(Boolean).join(" — "),
            due: new Date(today),
            stage: -1,
          },
        });
      await tx.reviewSettings.upsert({
        where: { userId },
        create: { userId, revision: 1 },
        update: { revision: { increment: 1 } },
      });
    };
    if (command?.type === "save" || command?.type === "submit") {
      if (attempt.result && command.type === "save") return null;
      if (!attempt.result && !expired) {
        if (command.type === "save") {
          const { index: question, response } = command;
          const q = set.questions[question];
          if (!q || (response && q.options && !q.options.includes(response)))
            throw new Invalid("Check the question and response.");
          if (revision !== command.revision) {
            const last = answers.at(-1);
            if (
              command.revision !== revision - 1 ||
              last?.question !== question ||
              last.response !== response
            )
              return null;
          } else {
            await tx.mockAnswer.create({
              data: {
                ...identity,
                question,
                response,
                revision: ++revision,
                at: now,
              },
            });
            drafts[question] = response;
          }
        } else if (command.revision !== revision) return null;
      }
    }
    if (!attempt.result && (expired || command?.type === "submit")) {
      let total = 0,
        hits = 0;
      for (const [i, q] of set.questions.entries())
        if (q.allowed.length) {
          total++;
          if (correct(q, drafts[i])) hits++;
          else await review(q, i);
        }
      attempt.result = await tx.mockResult.create({
        data: {
          ...identity,
          submitted: expired ? deadline : now,
          expired,
          total,
          correct: hits,
        },
        include: { ratings: true },
      });
    }
    const result = attempt.result;
    if (command?.type === "result" && !result) return null;
    if (command?.type === "rate") {
      const { index: question, rating } = command;
      const q = set.questions[question];
      if (!result || !q?.rubric) return null;
      if (rating !== "Again" && !drafts[question].trim())
        throw new Invalid("Choose Again for a blank answer.");
      const old = result.ratings.find((r) => r.question === question);
      if (old && old.rating !== rating) return null;
      if (!old) {
        result.ratings.push(
          await tx.mockRating.create({
            data: { ...identity, question, rating },
          }),
        );
        if (rating !== "Clear") await review(q, question);
      }
    }
    return {
      id: attemptId,
      setKey,
      deadline,
      revision,
      finished: !!result,
      questions: set.questions.map((q, i) => {
        const response = drafts[i];
        const { topic, prompt, options, kind } = q;
        const view = { topic, prompt, options, kind, response };
        if (!result) return view;
        const hit = q.allowed.length ? correct(q, response) : null;
        const rating = result.ratings.find((r) => r.question === i)?.rating;
        return {
          ...view,
          hit,
          rating,
          reference: q.allowed.join(" / "),
          why: q.why,
          rubric: q.rubric,
          follow: !response.trim()
            ? "Start with the smallest example. What information do you need first?"
            : hit === false
              ? "Trace your answer step by step. Where does it first differ from the reference?"
              : hit
                ? "Change one assumption. Would your answer still hold?"
                : rating === "Clear"
                  ? "How would you defend this answer to a skeptical interviewer?"
                  : "Which rubric point needs stronger evidence? Give one specific example.",
        };
      }),
    };
  };
  if (open && open !== target && open.deadline <= now) await load(open, false);
  if (a?.type === "start" && !attempts.some((t) => t.request === a.request)) {
    if (target) await load(target, false);
    const set = bank.find((s) => s.key === a.key)!;
    target = await tx.mockAttempt.create({
      data: {
        userId,
        request: a.request,
        setKey: a.key,
        started: now,
        deadline: new Date(now.getTime() + set.minutes * 60000),
      },
      include: { result: { include: { ratings: true } } },
    });
    attempts.unshift(target);
  }
  const attempt = target ? await load(target, true) : undefined;
  if (attempt === null) return conflict;
  const reviews = attempt?.finished
    ? await tx.practiceItem.findMany({
        where: { userId, id: { startsWith: "mock-" + attempt.setKey + "-" } },
        select: {
          id: true,
          due: true,
          events: {
            orderBy: { revision: "desc" },
            take: 1,
            select: { rating: true, day: true },
          },
        },
      })
    : [];
  const lessons = course.map((l) => ({
    ...l,
    done: done.some((d) => d.lesson === l.id),
  }));
  const daily = studyDay
    ? [false, true].flatMap((speaking) => {
        const group = lessons.filter(
          (l) => ["English", "HR"].includes(l.topic) === speaking,
        );
        return (
          group.find((l) =>
            done.some(
              (d) => d.lesson === l.id && localDay(timeZone, d.at) === today,
            ),
          ) ??
          group.find((l) => !l.done) ??
          []
        );
      })
    : [];
  return {
    status: 200,
    reviews: reviews.map((r) => ({
      id: r.id,
      due: r.due?.toISOString().slice(0, 10),
      rating: r.events[0]?.rating,
      day: r.events[0]?.day.toISOString().slice(0, 10),
    })),
    active: attempts.some((t) => !t.result),
    token,
    lessons,
    daily,
    now,
    today,
    timeZone,
    catalog,
    attempt,
    reservations: sundays.map((date, i) => ({
      date,
      key: catalog[i % catalog.length].key,
    })),
    history: attempts.flatMap((t) =>
      t.result
        ? [
            {
              id: t.id,
              key: t.setKey,
              submitted: t.result.submitted,
              expired: t.result.expired,
              correct: t.result.correct,
              total: t.result.total,
              ratings: t.result.ratings.map((r) => r.rating),
            },
          ]
        : [],
    ),
  };
}
