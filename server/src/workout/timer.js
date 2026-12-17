export const MIN_TARGET_MINUTES = 60;
export const MAX_TARGET_MINUTES = 90;

export function sessionTimer(session) {
  return session.timer ?? {
    targetMinutes: MIN_TARGET_MINUTES,
    elapsedMs: 0,
    runningSince: session.startedAt,
  };
}

export function stopTimer(session, now) {
  const timer = sessionTimer(session);
  const elapsedMs = timer.runningSince
    ? timer.elapsedMs + Math.max(0, now.getTime() - timer.runningSince.getTime())
    : timer.elapsedMs;
  return { targetMinutes: timer.targetMinutes, elapsedMs, runningSince: null };
}
