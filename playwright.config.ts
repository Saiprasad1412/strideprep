import { defineConfig } from "@playwright/test";
import path from "node:path";
for (const key of [
  "TEMP",
  "TMP",
  "TMPDIR",
  "USERPROFILE",
  "LOCALAPPDATA",
  "APPDATA",
  "HOME",
  "npm_config_cache",
]) {
  if (
    !process.env[key] ||
    !path.resolve(process.env[key]!).startsWith("D:\\StridePrep\\")
  )
    throw Error("Source scripts/local.ps1 first");
}
const baseURL = "http://127.0.0.1:5173";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 120000,
  use: { actionTimeout: 8000, colorScheme: "light" },
  reporter: "list",
  webServer: [
    {
      command: "npm.cmd run dev -w api",
      url: "http://127.0.0.1:3001/api/health",
    },
    { command: "npm.cmd run dev -w web", url: baseURL },
  ],
  projects: [
    {
      name: "installed-chrome",
      use: {
        baseURL,
        launchOptions: {
          executablePath: process.env.PLAYWRIGHT_BROWSERS_PATH ? undefined :
            "C:/Program Files/Google/Chrome/Application/chrome.exe",
          args: [
            "--disable-gpu",
            "--disable-background-networking",
            "--disable-crash-reporter",
          ],
        },
      },
    },
  ],
});
