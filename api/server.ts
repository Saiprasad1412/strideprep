import { createApp } from "./app.js";
import { readCatalog } from "./data.js";
import { productionServer } from "./config.js";

const production = process.env.NODE_ENV === "production";
if (
  !production &&
  !process.env.DATABASE_URL?.startsWith("postgresql://strideprep_runtime:")
)
  throw Error("Local runtime role required");
const port = production ? productionServer(process.env) : 3001;
createApp(readCatalog).listen(port, production ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("API listening on port", port),
);
