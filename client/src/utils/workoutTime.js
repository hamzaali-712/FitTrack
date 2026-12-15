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
