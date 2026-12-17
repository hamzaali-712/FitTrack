export function formatClock(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function countdownRemaining(clock, now, limitMs) {
  const value = clock.endsAt === null ? clock.remainingMs : clock.endsAt - now;
  return Math.min(limitMs, Math.max(0, value));
}

export function readCountdown(value, durationMs) {
  const initial = { endsAt: null, remainingMs: durationMs };
  try {
    const parsed = JSON.parse(value);
    if (
      !parsed || !Number.isFinite(parsed.remainingMs) || parsed.remainingMs < 0 ||
      parsed.remainingMs > durationMs ||
      (parsed.endsAt !== null && (!Number.isSafeInteger(parsed.endsAt) || parsed.endsAt <= 0))
    ) return initial;
    return parsed;
  } catch {
    return initial;
  }
}

export function workoutElapsedMs(timer, serverNow) {
  return timer.elapsedMs + (timer.runningSince ? Math.max(0, serverNow - Date.parse(timer.runningSince)) : 0);
}

export function readTargetPreference(userId) {
  try {
    const minutes = Number(localStorage.getItem(`fittrack-workout-target:${userId}`));
    if (Number.isInteger(minutes) && minutes >= 60 && minutes <= 90) return minutes;
  } catch {
    // A new workout can still use the default when storage is unavailable.
  }
  return 60;
}

export function rememberTarget(userId, minutes) {
  try {
    localStorage.setItem(`fittrack-workout-target:${userId}`, String(minutes));
  } catch {
    // The current workout keeps its server-confirmed target.
  }
}
