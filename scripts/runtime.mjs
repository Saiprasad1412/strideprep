import { PrismaClient } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import dotenv from "dotenv";
const owner = dotenv.parse(readFileSync(".local/owner.env")).DATABASE_URL;
if (!/^postgresql:\/\/[^@/?#]+@127\.0\.0\.1:55433\/strideprep_dev$/.test(owner))
  throw Error("Wrong target");
const p = new PrismaClient({ datasourceUrl: owner });
try {
  const [row] =
    await p.$queryRaw`SELECT current_database() AS db,current_setting('data_directory') AS dir,inet_server_port() AS port`;
  if (
    row.db !== "strideprep_dev" ||
    row.port !== 55433 ||
    row.dir.replaceAll("\\", "/").toLowerCase() !== "d:/strideprep/.local/pg"
  )
    throw Error();
  const pass = randomBytes(32).toString("hex");
  await p.$transaction(async (tx) => {
    for (const sql of [
      "SET LOCAL log_statement='none'",
      "SET LOCAL log_min_error_statement='panic'",
      "SET LOCAL log_min_duration_statement=-1",
      "SET LOCAL password_encryption='scram-sha-256'",
      "CREATE ROLE strideprep_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD '" +
        pass +
        "'",
      "REVOKE CREATE, TEMPORARY ON DATABASE strideprep_dev FROM PUBLIC",
      "REVOKE CREATE ON SCHEMA public FROM PUBLIC",
      "GRANT CONNECT ON DATABASE strideprep_dev TO strideprep_runtime",
      "GRANT USAGE ON SCHEMA public TO strideprep_runtime",
      'GRANT SELECT ON "Curriculum","ActiveDay","Slot","Question","Prerequisite" TO strideprep_runtime',
      'GRANT SELECT, INSERT ON "ReviewSettings","PracticeItem","PracticeEvent" TO strideprep_runtime',
      'GRANT UPDATE (revision,daily,intervals) ON "ReviewSettings" TO strideprep_runtime',
      'GRANT UPDATE (state,confidence,notes,bookmark,mistake,prompt,answer,due,stage) ON "PracticeItem" TO strideprep_runtime',
      'GRANT SELECT,INSERT ON "LessonDone","MockAttempt","MockAnswer","MockResult","MockRating" TO strideprep_runtime',
      'GRANT SELECT,INSERT ON "ChallengeRevision","Completion" TO strideprep_runtime',
      'GRANT SELECT,INSERT ON "User","Preferences" TO strideprep_runtime',
      'GRANT UPDATE ("name","passwordHash") ON "User" TO strideprep_runtime',
      'GRANT UPDATE ("timeZone") ON "Preferences" TO strideprep_runtime',
      'GRANT SELECT,INSERT,DELETE ON "Session","ResetToken" TO strideprep_runtime',
    ])
      await tx.$executeRawUnsafe(sql);
    writeFileSync(
      ".local/runtime.env",
      "DATABASE_URL=postgresql://strideprep_runtime:" +
        pass +
        "@127.0.0.1:55433/strideprep_dev\n",
      { flag: "wx" },
    );
  });
  writeFileSync(".env", readFileSync(".local/runtime.env"));
  console.log("Runtime configured");
} catch {
  console.error("Runtime setup failed, inspect local target and role state");
  process.exitCode = 1;
} finally {
  await p.$disconnect();
}
