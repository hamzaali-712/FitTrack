import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import axe from "axe-core";

const planName = "Strength and stability";
const planDay = "Midweek strength";
const password = "Workout-test-only-45!";
const sessionPath = /\/workout\/[a-f\d]{24}$/;

async function register(page) {
  const email = `${randomUUID()}@example.test`;
  await page.goto("/register");
  await page.getByLabel("Name", { exact: true }).fill("Workout Member");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  return email;
}

async function choose(page, name) {
  await page.getByRole("searchbox", { name: "Search exercises" }).fill(name);
  await page.locator(".plan-picker-result").filter({ has: page.getByText(name, { exact: true }) })
    .getByRole("button", { name: "Add", exact: true }).click();
}

async function createPlan(page, { multiple = false } = {}) {
  await page.goto("/plans");
  await page.getByRole("button", { name: "Create plan" }).click();
  await page.getByLabel("Plan name").fill(planName);
  await page.getByLabel("First workout day").fill(planDay);
  await page.getByRole("button", { name: "Create and edit" }).click();
  await expect(page.getByRole("heading", { name: "Edit workout plan" })).toBeVisible();
  await page.getByRole("button", { name: "Choose exercises" }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await choose(page, "Forearm Plank");
  if (multiple) {
    await choose(page, "Barbell Back Squat");
    await choose(page, "Push-Up");
  }
  await page.getByRole("searchbox").press("Escape");
  await expect(page.getByRole("button", { name: "Choose exercises" })).toBeFocused();
  return page.url().split("/").at(-1);
}

async function checkAccessibility(page) {
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const { dataset } = document.documentElement;
    const originalTheme = dataset.theme;
    const results = {};
    try {
      for (const theme of ["dark", "light"]) {
        dataset.theme = theme;
        const { violations } = await window.axe.run({
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        });
        results[theme] = violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }));
      }
      return results;
    } finally {
      dataset.theme = originalTheme;
    }
  });
  expect(violations).toEqual({ dark: [], light: [] });
}

async function checkWidth(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}

async function csrf(page) {
  const response = await page.request.get("/api/v1/auth/csrf");
  const { data } = await response.json();
  return { "X-CSRF-Token": data.csrfToken, Origin: new URL(page.url()).origin };
}

async function activeSession(page) {
  const response = await page.request.get("/api/v1/sessions/active");
  expect(response.ok()).toBe(true);
  return (await response.json()).data;
}

async function simulateUnavailable(route, message) {
  await route.fulfill({ status: 503, json: { error: { code: "SERVICE_UNAVAILABLE", message } } });
}

test("register, log in, start the saved order, log sets, recover the timers, and verify history and analytics", async ({ page }) => {
  const email = await register(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await createPlan(page, { multiple: true });
  await page.getByRole("button", { name: "Move Barbell Back Squat up" }).click();
  const squat = page.locator(".plan-exercise-row").filter({ hasText: "Barbell Back Squat" });
  await squat.getByLabel("Sets", { exact: true }).fill("2");
  await squat.getByLabel("Reps").fill("8");
  await squat.getByLabel("Weight kg").fill("62.25");
  await page.locator(".plan-exercise-row").filter({ hasText: "Forearm Plank" }).getByLabel("Seconds").fill("45");
  await checkWidth(page);
  await checkAccessibility(page);

  let starts = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/v1/sessions" && request.method() === "POST") starts += 1;
  });
  await page.getByRole("button", { name: "Start workout", exact: true }).evaluate((button) => {
    button.click();
    button.click();
  });
  await expect(page).toHaveURL(sessionPath);
  const workoutUrl = page.url();
  await expect(page.getByRole("heading", { name: "Barbell Back Squat" })).toBeVisible();
  expect(starts).toBe(1);
  const session = await activeSession(page);
  expect(session.exercises.map(({ nameSnapshot, targetSets, targetReps, targetDurationSec, targetWeightKg }) =>
    [nameSnapshot, targetSets, targetReps, targetDurationSec, targetWeightKg])).toEqual([
    ["Barbell Back Squat", 2, 8, null, 62.25], ["Forearm Plank", 3, null, 45, null], ["Push-Up", 3, 10, null, null],
  ]);
  await checkWidth(page);
  await checkAccessibility(page);
  await page.getByLabel("Daily target").selectOption("75");
  await expect(page.getByRole("status").filter({ hasText: "Daily target set to 75 minutes" })).toBeVisible();

  const movement = page.locator("iframe[title='Barbell Back Squat movement study']");
  await page.getByRole("button", { name: "Play movement" }).click();
  await expect(movement).toBeVisible();
  await expect(movement).toHaveAttribute("src", "/assets/exercise-motion/squat.svg");
  await expect.poll(() => movement.evaluate((frame) => frame.contentDocument.documentElement.animationsPaused())).toBe(false);
  await page.getByRole("button", { name: "Pause movement" }).click();
  await expect.poll(() => movement.evaluate((frame) => frame.contentDocument.documentElement.animationsPaused())).toBe(true);
  await page.getByRole("button", { name: "Resume movement" }).click();
  await expect.poll(() => movement.evaluate((frame) => frame.contentDocument.documentElement.animationsPaused())).toBe(false);
  await expect(page.getByText("Illustrative movement study. Awaiting qualified review.")).toBeVisible();

  const squatForm = page.getByRole("form", { name: "Set 1", exact: true });
  await squatForm.getByRole("button", { name: "Use targets" }).click();
  await expect(squatForm.getByLabel("Weight kg")).toHaveValue("62.25");
  await squatForm.getByLabel("Weight kg").fill("60");
  await squatForm.getByLabel("Completed").check();
  await squatForm.getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("progressbar", { name: "Sets completed" })).toHaveAttribute("value", "1");

  await page.getByRole("button", { name: "Next" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Forearm Plank", exact: true })).toBeFocused();
  await expect(page.getByRole("timer", { name: "Set countdown" })).toHaveText("00:45");
  await page.getByRole("button", { name: "Start set timer" }).click();
  await page.getByRole("button", { name: "Pause workout" }).click();
  await expect(page.getByRole("button", { name: "Resume workout" })).toBeEnabled();
  const elapsed = await page.getByRole("timer", { name: "Elapsed" }).textContent();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Forearm Plank", exact: true })).toBeVisible();
  await expect(page.getByLabel("Daily target")).toHaveValue("75");
  await expect(page.getByRole("timer", { name: "Elapsed" })).toHaveText(elapsed);
  await expect(page.getByRole("button", { name: "Pause set timer" })).toBeVisible();
  await page.getByRole("button", { name: "Pause set timer" }).click();
  const pausedSet = await page.getByRole("timer", { name: "Set countdown" }).textContent();
  await page.getByRole("button", { name: "Resume workout" }).click();
  await expect(page.getByRole("button", { name: "Pause workout" })).toBeEnabled();
  await page.clock.install();
  // fastForward delivers each due timer at most once, as with a throttled background tab.
  await page.clock.fastForward(4000);
  await expect(page.getByRole("timer", { name: "Elapsed" })).not.toHaveText(elapsed);
  await expect(page.getByRole("timer", { name: "Set countdown" })).toHaveText(pausedSet);

  const plankForm = page.getByRole("form", { name: "Set 1", exact: true });
  await plankForm.getByLabel("Seconds").fill("40");
  await plankForm.getByLabel("Completed").check();
  await plankForm.getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("progressbar", { name: "Sets completed" })).toHaveAttribute("value", "2");
  await page.getByRole("navigation", { name: "Workout exercises" }).getByRole("button", { name: /Push-Up/ }).click();
  await expect(page.getByRole("heading", { name: "Push-Up", exact: true })).toBeVisible();
  await expect(page.getByRole("timer", { name: "Rest countdown" })).toHaveText("01:00");
  await page.getByRole("button", { name: "Complete workout" }).click();
  await expect(page.getByText("Workout completed", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: planName })).toBeFocused();
  expect(await activeSession(page)).toBeNull();

  await page.getByRole("link", { name: "View workout history" }).click();
  await expect(page).toHaveURL(workoutUrl.replace("/workout/", "/history/"));
  await expect(page.getByRole("heading", { name: "Barbell Back Squat" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("region", { name: "Recent workouts" }).getByText(planDay)).toBeVisible();
  const summary = await page.request.get("/api/v1/dashboard/summary");
  expect((await summary.json()).data).toMatchObject({ completedWorkoutsThisWeek: 1, completedSetsThisWeek: 2, activeSessionId: null });
  const progress = await page.request.get("/api/v1/progress/summary");
  expect((await progress.json()).data.totalVolumeKg).toBe(480);
  await page.getByRole("button", { name: "Start today’s goal" }).click();
  await expect(page).toHaveURL(sessionPath);
  await expect(page.getByLabel("Daily target")).toHaveValue("75");
});

test("keeps a failed plan draft, resolves a lost start response, and distinguishes matching and conflicting sessions", async ({ page }) => {
  await register(page);
  const planId = await createPlan(page);
  const draftName = "Edited workout draft";
  await page.getByLabel("Plan name").fill(draftName);
  const planApi = `**/api/v1/plans/${planId}`;
  const failSave = (route) => route.request().method() === "PATCH"
    ? simulateUnavailable(route, "Plan save temporarily unavailable.") : route.continue();
  await page.route(planApi, failSave);
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Plan save temporarily unavailable.");
  await expect(page.getByLabel("Plan name")).toHaveValue(draftName);
  expect(await activeSession(page)).toBeNull();
  await page.unroute(planApi, failSave);

  await page.route("**/api/v1/sessions", async (route) => {
    const committed = await route.fetch();
    expect(committed.status()).toBe(201);
    await simulateUnavailable(route, "Start response lost.");
  }, { times: 1 });
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page).toHaveURL(sessionPath);
  const originalUrl = page.url();
  await page.getByRole("link", { name: "Back to workout plan" }).click();
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page).toHaveURL(originalUrl);

  await page.getByRole("link", { name: "Back to workout plan" }).click();
  await page.getByLabel("Day name").fill("Updated day");
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("A workout is already active.");
  await expect(page.getByLabel("Day name")).toHaveValue("Updated day");
  await page.getByRole("link", { name: "Resume active workout" }).click();
  await expect(page).toHaveURL(originalUrl);
  await expect(page.getByText(`${planDay} · 1 exercise`)).toBeVisible();
});

test("retains failed set edits, reconciles a concurrent write, and falls back to static exercise art", async ({ page }) => {
  await register(page);
  await createPlan(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page).toHaveURL(sessionPath);
  await expect(page.getByRole("heading", { name: "Forearm Plank", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Play movement" })).toHaveCount(0);
  const staticArt = page.locator(".workout-reference img");
  await expect(staticArt).toHaveAttribute("src", "/assets/exercise-illustrations/plank.svg");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/assets/exercise-motion/plank.svg", (route) => route.fulfill({ status: 404, body: "Missing SVG" }));
  await page.getByRole("button", { name: "Play movement" }).click();
  await expect(page.getByText("Movement preview unavailable.")).toBeVisible();
  await expect(staticArt).toBeVisible();

  const session = await activeSession(page);
  const setId = session.exercises[0].sets[0].id;
  const setApi = `/api/v1/sessions/${session.id}/sets/${setId}`;
  const form = page.getByRole("form", { name: "Set 1", exact: true });
  await form.getByLabel("Seconds").fill("50");
  await form.getByLabel("Completed").check();
  await page.route(`**${setApi}`, (route) => simulateUnavailable(route, "Set save temporarily unavailable."), { times: 1 });
  await form.getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("alert")).toContainText("Set save temporarily unavailable.");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
  await expect(form.getByLabel("Seconds")).toHaveValue("50");
  await expect(page.getByRole("button", { name: "Complete workout" })).toBeDisabled();

  const externalSave = await page.request.patch(setApi, {
    headers: await csrf(page), data: { version: session.version, durationSec: 42, completed: true },
  });
  expect(externalSave.ok()).toBe(true);
  await form.getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("alert")).toContainText("This workout changed in another tab");
  await expect(form.getByLabel("Seconds")).toHaveValue("50");
  await expect(form.getByText("Saved values · 42 sec")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  await form.getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Forearm Plank, set 1 saved" })).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(form.getByLabel("Seconds")).toHaveValue("50");
  await expect(form.getByLabel("Completed")).toBeChecked();
});

test("rejects a stale plan version, starts the chosen day only, and validates workout targets", async ({ page }) => {
  await register(page);
  const planId = await createPlan(page);
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page.getByRole("status")).toHaveText("Plan saved successfully.");
  const planApi = `/api/v1/plans/${planId}`;
  const { data: original } = await (await page.request.get(planApi)).json();
  const { data: catalog } = await (await page.request.get("/api/v1/exercises?limit=50")).json();
  const pushUp = catalog.find((exercise) => exercise.slug === "push-up");
  const updated = await page.request.patch(planApi, {
    headers: await csrf(page),
    data: {
      version: original.version,
      days: [...original.days, {
        label: "Second day", weekday: 4,
        exercises: [{ exerciseId: pushUp.id, position: 0, targetSets: 1, targetReps: 12, targetDurationSec: null, targetWeightKg: null }],
      }],
    },
  });
  expect(updated.ok()).toBe(true);
  await page.getByRole("button", { name: "Start workout", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Review changes from another tab" })).toBeFocused();
  expect(await activeSession(page)).toBeNull();
  await page.getByRole("button", { name: "Discard my draft and load latest" }).click();
  await expect(page.getByLabel("Day name").nth(1)).toHaveValue("Second day");
  await page.getByRole("button", { name: "Start workout", exact: true }).nth(1).click();
  await expect(page).toHaveURL(sessionPath);
  await expect(page.getByRole("heading", { name: "Push-Up", exact: true })).toBeVisible();
  const session = await activeSession(page);
  expect(session.dayLabelSnapshot).toBe("Second day");
  expect(session.exercises).toHaveLength(1);
  expect(session.exercises[0]).toMatchObject({ exerciseId: pushUp.id, targetSets: 1, targetReps: 12 });

  for (const invalid of [59, 90.5, 91]) {
    const response = await page.request.patch(`/api/v1/sessions/${session.id}/timer`, {
      headers: await csrf(page), data: { version: session.version, targetMinutes: invalid },
    });
    expect(response.status()).toBe(422);
  }
  const unchanged = await activeSession(page);
  expect(unchanged.version).toBe(session.version);
  expect(unchanged.timer.targetMinutes).toBe(60);
});
