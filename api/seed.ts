import { db, seed } from "./data.js";
try {
  await seed();
  console.log("Verified curriculum v1");
} catch {
  console.error(
    "Seed failed. Check local connection, migrations and v1 integrity.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
