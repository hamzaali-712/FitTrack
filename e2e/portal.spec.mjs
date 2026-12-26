import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import axe from "axe-core";

async function login(page) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("user@fittrack.example");
  await page.getByLabel("Password", { exact: true }).fill("FitTrack-User-Demo-2026!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
}

async function csrf(page) {
  const { data } = await (await page.request.get("/api/v1/auth/csrf")).json();
  return { Origin: new URL(page.url()).origin, "X-CSRF-Token": data.csrfToken };
}

test("all workspace pages keep consistent navigation, responsive layouts and accessible themes", async ({ page }, info) => {
  let releaseProfile;
  const profileReady = new Promise((resolve) => { releaseProfile = resolve; });
  await page.route("**/api/v1/profile", async (route) => {
    if (route.request().method() === "GET") await profileReady;
    await route.continue();
  });
  await login(page);
  await expect(page.getByLabel("Primary goal")).toBeDisabled();
  releaseProfile();
  await page.getByLabel("Primary goal").selectOption("strength");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Profile saved.");
  await page.reload();
  await expect(page.getByLabel("Primary goal")).toHaveValue("strength");
  const menu = page.getByRole("button", { name: "Open navigation", exact: true });
  if (page.viewportSize().width <= 1050) {
    await menu.click();
    await expect(page.getByRole("navigation", { name: "Account navigation" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  }
  for (const path of ["profile", "dashboard", "plans", "exercises", "history", "progress"]) {
    await page.goto(`/${path}`);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /loading/i })).toHaveCount(0);
    await page.evaluate(axe.source);
    for (const theme of ["dark", "light"]) {
      await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
      const violations = await page.evaluate(async () => (await window.axe.run({
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
      })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })));
      expect(violations, `${path} in ${theme}`).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(page.viewportSize().width);
    await page.screenshot({ path: info.outputPath(`${path}.png`), fullPage: true });
  }
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("resetting an old workout clock preserves the performed sets and target", async ({ page }, info) => {
  await login(page);
  const { data: exercises } = await (await page.request.get("/api/v1/exercises?limit=50")).json();
  const exercise = exercises.find(({ slug }) => slug === "push-up");
  const planResponse = await page.request.post("/api/v1/plans", { headers: { ...await csrf(page), "Idempotency-Key": randomUUID() },
    data: { name: "Clock recovery routine", description: "", days: [{ label: "Recovery day", weekday: null,
      exercises: [{ exerciseId: exercise.id, position: 0, targetSets: 1, targetReps: 10, targetDurationSec: null, targetWeightKg: null }] }] } });
  expect(planResponse.status()).toBe(201);
  const { data: plan } = await planResponse.json();
  await page.goto(`/plans/${plan.id}`);
  await expect(page.getByRole("heading", { name: "Edit workout plan", exact: true })).toBeVisible();
  await expect(page.locator(".plan-exercise-row")).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("plan-editor.png"), fullPage: true });
  const start = await page.request.post("/api/v1/sessions", { headers: { ...await csrf(page), "Idempotency-Key": randomUUID() },
    data: { planId: plan.id, dayId: plan.days[0].id, targetMinutes: 75 } });
  expect(start.ok()).toBe(true);
  const { data: session } = await start.json();
  await page.goto(`/workout/${session.id}`);
  const form = page.getByRole("form", { name: "Set 1", exact: true });
  await form.getByLabel("Reps", { exact: true }).fill("8");
  await form.getByLabel("Completed").check();
  await form.getByRole("button", { name: "Save set", exact: true }).click();
  await expect(page.getByRole("progressbar", { name: "Sets completed" })).toHaveAttribute("value", "1");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset workout clock", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Workout clock reset" })).toBeVisible();
  await expect(page.getByRole("timer", { name: "Elapsed", exact: true })).toHaveText("00:00");
  await expect(page.getByLabel("Daily target")).toHaveValue("75");
  await expect(form.getByLabel("Reps", { exact: true })).toHaveValue("8");
  await expect(form.getByLabel("Completed")).toBeChecked();
  await page.reload();
  await expect(page.getByRole("timer", { name: "Elapsed", exact: true })).toHaveText("00:00");
  await expect(form.getByLabel("Completed")).toBeChecked();
  await page.screenshot({ path: info.outputPath("workout.png"), fullPage: true });
});
