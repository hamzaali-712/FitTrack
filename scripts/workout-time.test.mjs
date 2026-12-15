import assert from "node:assert/strict";
import { test } from "node:test";
import { countdownRemaining, formatClock, readCountdown } from "../client/src/utils/workoutTime.js";

test("the countdown uses a deadline across delayed ticks and pauses without losing fractional time", () => {
  const duration = 60_000;
  const running = readCountdown('{"endsAt":100000,"remainingMs":60000}', duration);
  assert.equal(countdownRemaining(running, 55_025, duration), 44_975);
  assert.equal(countdownRemaining(running, 105_025, duration), 0);
  assert.equal(countdownRemaining(running, 0, duration), duration);
  const paused = { endsAt: null, remainingMs: 44_975 };
  assert.equal(countdownRemaining(paused, 233_025, duration), 44_975);
  assert.equal(formatClock(Math.ceil(paused.remainingMs / 1_000)), "00:45");
  assert.equal(formatClock(3_600), "60:00");
});

test("empty or invalid stored countdown data resets to the declared duration", () => {
  const duration = 60_000;
  for (const value of [null, "{}", "invalid", '{"endsAt":null,"remainingMs":60001}', '{"endsAt":"bad","remainingMs":3000}']) {
    assert.deepEqual(readCountdown(value, duration), { endsAt: null, remainingMs: duration });
  }
});
