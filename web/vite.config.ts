import { labels } from "./routes";
import type { Connect } from "vite";
import { readFile } from "node:fs/promises";
function missingPage(html: () => Promise<string>): Connect.NextHandleFunction {
  return (req, res, next) => {
    const path = req.url?.split("?")[0].slice(1).replace(/\/+$/, "") ?? "";
    if (
      req.method !== "GET" ||
      !req.headers.accept?.includes("text/html") ||
      Object.hasOwn(labels, path) ||
      path === "api" ||
      path.startsWith("api/")
    )
      return next();
    html()
      .then((body) => {
        res.writeHead(404, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(body);
      })
      .catch(next);
  };
}
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "strideprep-status",
      configureServer(server) {
        server.middlewares.use(
          missingPage(async () =>
            server.transformIndexHtml(
              "/",
              await readFile(server.config.root + "/index.html", "utf8"),
            ),
          ),
        );
      },
      configurePreviewServer(server) {
        server.middlewares.use(
          missingPage(() =>
            readFile(server.config.root + "/dist/index.html", "utf8"),
          ),
        );
      },
    },
  ],
  server: {
    host: "127.0.0.1",
    strictPort: true,
    fs: { allow: [".", "../node_modules", "../routes.json"] },
    proxy: { "/api": "http://127.0.0.1:3001" },
  },
});
