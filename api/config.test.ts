import { expect, test } from "vitest";
import { productionServer } from "./config.js";

test("production requires dedicated runtime DB, HTTPS origin and port", () => {
  const env = {
    DATABASE_URL:
      "postgresql://strideprep_runtime:example@db.invalid/app?sslmode=require&sslaccept=strict",
    APP_ORIGIN: "https://app.invalid",
    PORT: "8080",
  };
  expect(productionServer(env)).toBe(8080);
  for (const override of [
    { DATABASE_URL: undefined },
    { DATABASE_URL: env.DATABASE_URL.split("?")[0] },
    { DATABASE_URL: env.DATABASE_URL.replace("&sslaccept=strict", "") },
    { DATABASE_URL: env.DATABASE_URL.replace("sslaccept=strict", "sslaccept=accept_invalid_certs") },
    { DATABASE_URL: env.DATABASE_URL.replace("strideprep_runtime", "owner") },
    { DATABASE_URL: env.DATABASE_URL.replace("/app", "/strideprep_dev") },
    { APP_ORIGIN: undefined },
    { APP_ORIGIN: "http://app.invalid" },
    { APP_ORIGIN: env.APP_ORIGIN + "/" },
    { PORT: undefined },
    { PORT: "65536" },
  ])
    expect(() => productionServer({ ...env, ...override })).toThrow();
});
