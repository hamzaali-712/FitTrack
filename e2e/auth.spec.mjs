import { expect, test } from "@playwright/test";
import axe from "axe-core";

async function login(page, admin = false, protectedPath) {
  await page.goto(protectedPath ?? (admin ? "/admin/login" : "/login"));
  if (protectedPath) await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(admin ? "admin@fittrack.example" : "user@fittrack.example");
  await page.getByLabel("Password", { exact: true }).fill(admin ? "FitTrack-Admin-Demo-2026!" : "FitTrack-User-Demo-2026!");
  const [response] = await Promise.all([
    page.waitForResponse((result) => result.request().method() === "POST" && result.url().endsWith(admin ? "/auth/admin/login" : "/auth/login")),
    page.getByRole("button", { name: "Sign in", exact: true }).click(),
  ]);
  await expect(page).toHaveURL(protectedPath ? /\/plans$/ : admin ? /\/admin$/ : /\/profile$/);
  return response;
}

async function checkPortalAccessibility(page) {
  await page.evaluate(axe.source);
  for (const theme of ["dark", "light"]) {
    await page.evaluate((theme) => { document.documentElement.dataset.theme = theme; }, theme);
    const violations = await page.evaluate(async () => (await window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })));
    expect(violations).toEqual([]);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

test("admin portal signs in, restores its session, shows counts and revokes on logout", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await checkPortalAccessibility(page);
  const loginResponse = await login(page, true);
  await expect(page.getByRole("heading", { name: "Application overview" })).toBeVisible();
  await expect(page.locator(".admin-metrics dt")).toHaveText(["Users", "Exercises", "Plans", "Sessions"]);
  await checkPortalAccessibility(page);
  const cookie = (await page.context().cookies()).find(({ name }) => name === "fittrack.sid");
  expect(cookie.httpOnly).toBe(true);
  // Check the server policy directly; Windows WebKit reports SameSite=None in cookie metadata.
  expect(await loginResponse.headerValue("set-cookie")).toMatch(/;\s*SameSite=Lax(?:;|$)/i);
  expect(await page.evaluate(() => document.cookie.includes("fittrack.sid="))).toBe(false);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Application overview" })).toBeVisible();
  await page.getByRole("link", { name: "User portal", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  const mobileMenu = page.getByRole("button", { name: "Open navigation", exact: true });
  if (page.viewportSize().width <= 1050) await mobileMenu.click();
  await page.getByRole("link", { name: "Admin portal", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  const replay = await page.request.get("/api/v1/admin/overview", { headers: { cookie: `${cookie.name}=${cookie.value}` } });
  expect(replay.status()).toBe(401);
});

test("users cannot enter admin portal or elevate privileges through profile edits", async ({ page }) => {
  await login(page, false, "/plans");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Access restricted" })).toBeVisible();
  expect((await page.request.get("/api/v1/admin/overview")).status()).toBe(403);
  const { data } = await (await page.request.get("/api/v1/auth/csrf")).json();
  const escalation = await page.request.patch("/api/v1/profile", {
    headers: { origin: new URL(page.url()).origin, "x-csrf-token": data.csrfToken }, data: { role: "admin" },
  });
  expect(escalation.status()).toBe(422);
  await page.getByRole("link", { name: "Return to your account" }).click();
  await expect(page.getByRole("heading", { name: "Profile and preferences" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.goto("/admin/login");
  await page.getByLabel("Email", { exact: true }).fill("user@fittrack.example");
  await page.getByLabel("Password", { exact: true }).fill("FitTrack-User-Demo-2026!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Email or password is incorrect.");
  expect((await page.request.get("/api/v1/auth/session")).status()).toBe(401);
});

test("expired session responses return the user to login", async ({ page }) => {
  await login(page);
  await page.route("**/api/v1/profile", (route) => route.request().method() === "PATCH" ? route.fulfill({ status: 401,
    contentType: "application/json", body: JSON.stringify({ error: { code: "UNAUTHENTICATED", message: "Sign in to continue." } }) }) : route.continue());
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page).toHaveURL(/\/login$/);
});
