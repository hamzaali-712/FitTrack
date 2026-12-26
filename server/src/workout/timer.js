export const MIN_TARGET_MINUTES = 60;
export const MAX_TARGET_MINUTES = 90;
export const MAX_RUNNING_INTERVAL_MS = 4 * 60 * 60 * 1000;

export function sessionTimer(session) {
  return session.timer ? {
    targetMinutes: session.timer.targetMinutes,
    elapsedMs: session.timer.elapsedMs,
    runningSince: session.timer.runningSince,
  } : {
    targetMinutes: MIN_TARGET_MINUTES,
    elapsedMs: 0,
    runningSince: session.startedAt,
  };
}

export function effectiveTimer(session, now = new Date()) {
  const timer = sessionTimer(session);
  if (!timer.runningSince || now.getTime() - timer.runningSince.getTime() <= MAX_RUNNING_INTERVAL_MS) return timer;
  // A forgotten tab must not add days of training time. Saved sets remain intact.
  return { ...timer, elapsedMs: timer.elapsedMs + MAX_RUNNING_INTERVAL_MS, runningSince: null, autoPaused: true };
}

export function stopTimer(session, now) {
  const timer = effectiveTimer(session, now);
  const elapsedMs = timer.runningSince
    ? timer.elapsedMs + Math.max(0, now.getTime() - timer.runningSince.getTime())
    : timer.elapsedMs;
  return { targetMinutes: timer.targetMinutes, elapsedMs, runningSince: null };
}
