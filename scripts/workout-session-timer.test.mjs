import assert from "node:assert/strict";
import { test } from "node:test";
import { workoutElapsedMs } from "../client/src/utils/workoutTime.js";
import { completedDurationMinutes } from "../server/src/analytics/metrics.js";
import { sessionTimer, stopTimer } from "../server/src/workout/timer.js";

test("the server folds running intervals once, and paused time stays out of history and dashboard duration", () => {
  const at = (seconds) => new Date(seconds * 1000);
  const session = { startedAt: at(10) };
  assert.deepEqual(sessionTimer(session), { targetMinutes: 60, elapsedMs: 0, runningSince: at(10) });
  const paused = stopTimer(session, at(70));
  assert.deepEqual(paused, { targetMinutes: 60, elapsedMs: 60_000, runningSince: null });
  assert.deepEqual(stopTimer({ ...session, timer: paused }, at(620)), paused);
  const resumed = { ...session, timer: { ...paused, targetMinutes: 85, runningSince: at(620) } };
  const timer = stopTimer(resumed, at(683));
  assert.deepEqual(timer, { targetMinutes: 85, elapsedMs: 123_000, runningSince: null });
  const completed = { ...session, status: "completed", completedAt: at(683) };
  assert.equal(completedDurationMinutes({ ...completed, timer }), 2);
  assert.equal(completedDurationMinutes(completed), 11);
  assert.equal(completedDurationMinutes({ ...completed, timer: { ...timer, elapsedMs: 0 } }), 0);
});

test("the display derives elapsed time from a server timestamp after a delayed tick or refresh", () => {
  const timer = { elapsedMs: 30_250, runningSince: new Date(150_000).toISOString() };
  assert.equal(workoutElapsedMs(timer, 211_000), 91_250);
  assert.equal(workoutElapsedMs(timer, 140_000), 30_250);
  assert.equal(workoutElapsedMs({ ...timer, runningSince: null }, 999_000), 30_250);
});
