import { productionDatabase } from "./config.js";
import { PrismaClient, type Prisma } from "@prisma/client";
import dotenv from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

export const root = new URL(
  existsSync(new URL("../curriculum/", import.meta.url)) ? "../" : "../../",
  import.meta.url,
);
const production = process.env.NODE_ENV === "production";
if (!production) dotenv.config({ path: new URL(".env", root), quiet: true });
export function local(url: string | undefined) {
  if (
    !/^postgresql:\/\/[^@/?#]+@127\.0\.0\.1:55433\/strideprep_dev$/.test(
      url ?? "",
    )
  )
    throw Error("Expected isolated local database");
  return new PrismaClient({ datasourceUrl: url });
}
if (production) productionDatabase(process.env.DATABASE_URL);
export const db =
  !production && process.env.DATABASE_URL
    ? local(process.env.DATABASE_URL)
    : new PrismaClient();
export const version = 1;

export async function readCatalog(client: Prisma.TransactionClient = db) {
  const record = await client.curriculum.findUniqueOrThrow({
    where: { version },
    include: {
      questions: {
        orderBy: { sourceRow: "asc" },
        include: { requires: { orderBy: { position: "asc" } } },
      },
      days: {
        orderBy: { day: "asc" },
        include: { slots: { orderBy: { position: "asc" } } },
      },
    },
  });
  return {
    version,
    questions: record.questions.map(({ version, requires, ...q }) => ({
      ...q,
      requires: requires.map((r) => r.requiredId),
    })),
    days: record.days.map(({ day, minutes, slots }) => ({
      day,
      minutes,
      ids: slots.map((s) => s.questionId),
    })),
  };
}
export type Catalog = Awaited<ReturnType<typeof readCatalog>>;
const json = (name: string) =>
  JSON.parse(
    readFileSync(new URL("curriculum/" + name + ".json", root), "utf8"),
  );
export function snapshot(): Catalog {
  return { version, questions: json("catalog"), days: json("schedule") };
}

export async function seed(client = db) {
  if (production) {
    if (
      productionDatabase(process.env.DATABASE_URL).username ===
      "strideprep_runtime"
    )
      throw Error("Seed role required");
  } else if (
    !/^postgresql:\/\/[^@/?#]+@127\.0\.0\.1:55433\/strideprep_dev$/.test(
      process.env.DATABASE_URL ?? "",
    )
  )
    throw Error("Expected isolated local database");
  const expected = snapshot();
  const { questions, days } = expected;
  const { validate, schedule } = await import(
    new URL("curriculum/index.mjs", root).href
  );
  validate(questions, days);
  if (!isDeepStrictEqual(schedule(questions), days))
    throw Error("Schedule mismatch");
  await client.$transaction(
    async (tx) => {
      if (!(await tx.curriculum.findUnique({ where: { version } }))) {
        await tx.curriculum.create({ data: { version } });
        await tx.question.createMany({
          data: questions.map(({ requires, ...q }) => ({ ...q, version })),
        });
        await tx.prerequisite.createMany({
          data: questions.flatMap((q) =>
            q.requires.map((requiredId, i) => ({
              version,
              questionId: q.id,
              requiredId,
              position: i + 1,
            })),
          ),
        });
        await tx.activeDay.createMany({
          data: days.map(({ day, minutes }) => ({ version, day, minutes })),
        });
        await tx.slot.createMany({
          data: days.flatMap((d) =>
            d.ids.map((questionId, i) => ({
              version,
              day: d.day,
              questionId,
              position: i + 1,
            })),
          ),
        });
      }
      if (!isDeepStrictEqual(await readCatalog(tx), expected))
        throw Error("Immutable version mismatch");
    },
    { timeout: 15000 },
  );
}
