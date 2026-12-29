import assert from "node:assert/strict";
import request from "supertest";

process.env.NODE_ENV = "production";
process.env.APP_ORIGIN = "https://strideprep.invalid";
process.env.DATABASE_URL =
  "postgresql://strideprep_runtime:test@localhost:1/smoke?sslmode=require&sslaccept=strict";
const { createApp } = await import("../api/dist/app.js");
const client = request(createApp(() => assert.fail("Unexpected catalog read")));
const html = (path) => client.get(path).accept("html");
const home = await html("/").expect(200).expect("Content-Type", /html/);
const csp = home.headers["content-security-policy"];
assert.match(csp, /script-src 'self';/);
assert.match(csp, /style-src 'self' 'unsafe-inline';/);
const asset = home.text.match(/src="(\/assets\/[^"]+\.js)"/);
assert.ok(asset);
await client
  .get(asset[1])
  .expect(200)
  .expect("Content-Type", /javascript/);
for (const path of ["/dashboard", "/dsa/?day=1", "/analytics"])
  await html(path).expect(200, home.text);
for (const path of ["/missing", "/constructor", "/.env", "/%2eenv"])
  await html(path).expect(404, home.text);
await html("/api/health").expect(200, { status: "ok" });
await client
  .get("/api/catalog")
  .expect(401)
  .expect("Cache-Control", "no-store");
for (const path of ["/api", "/api/missing"])
  await html(path).expect(404, { error: "Not found" });
console.log("Production routing smoke passed");
