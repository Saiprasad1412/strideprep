import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import dotenv from "dotenv";
import { local } from "../api/data";

test("local study journey", async ({ page: p, context }) => {
  const owner = local(
    dotenv.parse(readFileSync(".local/owner.env")).DATABASE_URL,
  );
  const email = randomUUID() + "@example.invalid";
  const other = randomUUID() + "@example.invalid";
  const password = randomUUID();
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const main = p.locator("main");
  const check = async (path: string) => {
    const response = await p.goto("/" + path);
    expect(response?.status()).toBe(path === "missing" ? 404 : 200);
    if (path === "missing") await expect(main).toContainText("Page not found");
    await expect(main.locator("h1").first()).toBeVisible();
    await expect(main.getByRole("alert")).toHaveCount(0);
    await expect(
      p.locator('a[href^="/mock-"], a[href^="/core-fundamentals"]'),
    ).toHaveCount(0);
    await expect(main).not.toContainText(
      /core fundamentals|mock interviews?|lesson progress|continue lessons|finish a lesson|core lessons/i,
    );
    expect
      .soft(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path,
      )
      .toBeTruthy();
  };
  const where = { email: { in: [email, other] } };
  expect(await owner.user.count({ where })).toBe(0);
  let complete = false;
  try {
    await p.goto("/");
    expect((await p.request.get("/api/catalog")).status()).toBe(401);
    await expect(main).not.toContainText("Question catalog");
    await p.getByRole("link", { name: "Create account", exact: true }).click();
    await p.getByLabel("Display name").fill("Local QA");
    await p.getByLabel("Email address").fill(email);
    await p.locator("[name=password]").fill(password);
    await button("Create account").click();
    await expect(p).toHaveURL("/onboarding");
    expect((await p.request.get("/api/catalog")).status()).toBe(403);
    await expect(
      p.getByRole("button", { name: /90 days.*Recommended/ }),
    ).toHaveAttribute("aria-pressed", "true");
    await button("Preview schedule").click();
    await button("Confirm start").click();
    await expect(p.locator("#tasks")).toContainText("Day 1 of 90");
    await check("calendar");
    await button("Mark solved").click();
    await expect(main.getByText(/Assigned /).first()).toBeVisible();
    await button("Preview skip").click();
    await button("Cancel").click();
    await check("profile");
    await p.getByLabel("Display name").fill("QA Updated");
    await p.getByLabel("Study time zone").selectOption("Asia/Kolkata");
    await button("Save profile").click();
    await expect(main).toContainText("Profile saved");
    await check("settings");
    await expect(main).toContainText("QA Updated");
    await check("dsa");
    await main.getByText("Practice & notes").first().click();
    await p.getByLabel("Personal notes").first().fill("QA recall");
    await p.locator("[name=bookmark]").first().check();
    await button("Save details").click();
    await expect(main.getByRole("status")).toHaveText("Saved");
    await check("bookmarks");
    await expect(p.getByLabel("Personal notes").first()).toHaveValue(
      "QA recall",
    );
    await check("dashboard");
    await expect(
      main.getByRole("heading", { name: "Today", exact: true }),
    ).toBeVisible();
    await expect(main.locator(".action")).toContainText("Continue");
    await button("Practice").click();
    await expect(p.locator("#Practice a")).toHaveText([
      "DSA Practice",
      "SQL Practice",
    ]);
    await expect(p.getByRole("link", { name: "SQL Practice" })).toBeVisible();
    await p.keyboard.press("Escape");
    // Exercise Sunday rendering without changing the stored plan.
    await p.route("**/api/auth/challenge", async (route) => {
      const response = await route.fetch();
      const view = await response.json();
      const date = new Date(view.today + "T00:00Z");
      date.setUTCDate(date.getUTCDate() + ((7 - date.getUTCDay()) % 7));
      await route.fulfill({
        response,
        json: { ...view, today: date.toISOString().slice(0, 10) },
      });
    });
    await check("my-day");
    await expect(
      main.getByRole("heading", { name: "Weekly Revision Day" }),
    ).toBeVisible();
    await expect(main.locator(".weekly")).toContainText("Saved mistakes");
    await p.unroute("**/api/auth/challenge");
    await check("analytics");
    await expect(main.getByText("Activity map")).toBeVisible();
    await expect(main).toContainText(/1 \/ 424/);
    await p.screenshot({ path: ".tmp/analytics.png" });
    await button("Use dark theme").click();
    await p.setViewportSize({ width: 390, height: 844 });
    for (const path of [
      "dashboard",
      "my-day",
      "analytics",
      "calendar",
      "dsa",
      "sql",
      "smart-revision",
      "flashcards",
      "mistake-notebook",
      "bookmarks",
      "profile",
      "account",
      "settings",
    ])
      await check(path);
    await expect(p.locator("html")).toHaveClass(/dark/);
    for (const path of [
      "core-fundamentals",
      "mock-interviews",
      "mock-results",
    ]) {
      await p.goto("/" + path);
      await expect(main.locator("h1").first()).toBeVisible();
      await expect(main).not.toContainText("Page not found");
    }
    await check("settings");
    await button("Revision").click();
    await p.screenshot({ path: ".tmp/menu.png" });
    await p.keyboard.press("Escape");
    await expect(button("Revision")).toBeFocused();
    await p.getByLabel("Theme on this browser").selectOption("system");
    await expect(p.locator("html")).not.toHaveClass(/dark/);
    await button("Sign out").click();
    await expect(p).toHaveURL("/");
    await p.goto("/analytics");
    await expect(main).toContainText("Sign in to continue");
    await check("register");
    await p.getByLabel("Display name").fill("Second QA");
    await p.getByLabel("Email address").fill(other);
    await p.locator("[name=password]").fill(randomUUID());
    await button("Create account").click();
    await expect(p).toHaveURL("/onboarding");
    await check("bookmarks");
    await expect(main).toContainText("Create your study plan");
    await p.goto("/onboarding");
    await p.getByRole("button", { name: /30 days/ }).click();
    await button("Preview schedule").click();
    await expect(main).toContainText(/30 study days.*120 questions/);
    await button("Confirm start").click();
    await expect(p.locator("#tasks")).toContainText("Day 1 of 30");
    await check("bookmarks");
    await expect(main).toContainText("No matching questions");

    await check("settings");
    await button("Sign out").click();
    await expect(p).toHaveURL("/");
    for (const path of [
      "",
      "register",
      "forgot",
      "reset",
      "about",
      "privacy",
      "missing",
      "login",
    ])
      await check(path);
    await p.getByLabel("Email address").fill(email);
    await p.locator("[name=password]").fill(password);
    await button("Sign in").click();
    await expect(p).toHaveURL("/dashboard");
    await p.route("**/api/auth/session", (r) => r.abort());
    await p.goto("/profile");
    await expect(main.getByRole("alert")).toBeVisible();
    await p.unroute("**/api/auth/session");
    await main.getByText("Retry").click();
    await expect(p.getByLabel("Display name")).toHaveValue("QA Updated");
    expect(errors).toEqual([]);
    complete = true;
  } finally {
    await context.close().catch(() => {});
    try {
      const removed = await owner.user.deleteMany({ where });
      expect(await owner.user.count({ where })).toBe(0);
      if (complete) expect(removed.count).toBe(2);
    } finally {
      await owner.$disconnect();
    }
  }
});
