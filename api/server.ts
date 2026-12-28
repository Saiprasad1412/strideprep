import { createApp } from "./app.js";
import { readCatalog } from "./data.js";
if (!process.env.DATABASE_URL?.startsWith("postgresql://strideprep_runtime:"))
  throw Error("Local runtime role required");
createApp(readCatalog).listen(3001, "127.0.0.1", () =>
  console.log("API on http://127.0.0.1:3001"),
);
