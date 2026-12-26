import { useEffect, useState } from "react";
import { countdownRemaining, formatClock, formatElapsed, readCountdown, workoutElapsedMs } from "../utils/workoutTime.js";

function useClock(running) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, [running]);
  return [now, setNow];
}

export function WorkoutCountdown({ durationSec, storageKey, timed }) {
  const limitMs = durationSec * 1000;
  const [clock, setClock] = useState(() => {
    try {
      return readCountdown(sessionStorage.getItem(storageKey), limitMs);
    } catch {
      return readCountdown(null, limitMs);
    }
  });
  const [now, setNow] = useClock(clock.endsAt !== null);
  const remainingMs = countdownRemaining(clock, now, limitMs);
  const running = clock.endsAt !== null && remainingMs > 0;
  const complete = remainingMs === 0;
  const label = timed ? "Set countdown" : "Rest countdown";

  function update(next) {
    setClock(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The countdown can still run in memory.
    }
  }

  function toggle() {
    const current = Date.now();
    const remaining = countdownRemaining(clock, current, limitMs);
    setNow(current);
    update(clock.endsAt !== null && remaining > 0
      ? { endsAt: null, remainingMs: remaining }
      : { endsAt: current + (remaining || limitMs), remainingMs: remaining || limitMs });
  }

  const action = running ? "Pause" : complete ? "Restart" : remainingMs < limitMs ? "Resume" : "Start";
  return (
    <section aria-labelledby="workout-countdown-label" className="workout-countdown">
      <div>
        <h3 id="workout-countdown-label">{label}</h3>
        <div aria-labelledby="workout-countdown-label" className="workout-countdown-clock" role="timer">
          {formatClock(Math.ceil(remainingMs / 1000))}
        </div>
      </div>
      <div className="plan-actions">
        <button className="button button-secondary" onClick={toggle} type="button">
          {action} {timed ? "set timer" : "rest timer"}
        </button>
        <button
          className="button button-secondary"
          disabled={!running && remainingMs === limitMs}
          onClick={() => update({ endsAt: null, remainingMs: limitMs })}
          type="button"
        >Reset</button>
      </div>
      <p className="workout-countdown-status" role="status">
        {complete ? "Time’s up." : running ? "Running" : remainingMs < limitMs ? "Paused" : "Ready"}
      </p>
    </section>
  );
}

const TARGETS = Array.from({ length: 31 }, (_, index) => 60 + index);

export default function WorkoutTimer({ timer, completed, total, busy, onChange }) {
  const [now] = useClock(Boolean(timer.runningSince));
  const serverNow = timer.serverNow + Math.max(0, now - timer.receivedAt);
  const autoPaused = timer.autoPaused || Boolean(timer.runningSince && serverNow - Date.parse(timer.runningSince) > 4 * 60 * 60 * 1000);
  const running = Boolean(timer.runningSince) && !autoPaused;
  const elapsed = workoutElapsedMs(timer, serverNow);
  const targetMs = timer.targetMinutes * 60_000;
  const remaining = Math.max(0, targetMs - elapsed);
  const targetPercent = Math.min(100, (elapsed / targetMs) * 100);

  return (
    <section aria-labelledby="workout-timer-title" className="workout-timer">
      <div className="workout-timer-heading">
        <h2 id="workout-timer-title">Workout timer</h2>
        <span className="workout-clock-state" role="status">{running ? "Running" : "Paused"}</span>
      </div>
      {autoPaused || elapsed >= 4 * 60 * 60 * 1000 ? <p className="workout-clock-warning" role="status">This timer was left running for a long time. Reset the clock if it does not reflect your training. Saved sets will be kept.</p> : null}
      <div className="workout-dial" style={{ "--workout-time-progress": `${targetPercent}%` }}>
        <div className="workout-dial-face">
          <span id="workout-remaining-label">Target remaining</span>
          <div aria-labelledby="workout-remaining-label" className="workout-clock" role="timer">
            {formatClock(Math.ceil(remaining / 1000))}
          </div>
          <span>{remaining === 0 ? "Target reached" : `of ${timer.targetMinutes} min`}</span>
        </div>
      </div>
      <div className="workout-timer-controls">
        <div className="workout-elapsed">
          <span id="workout-elapsed-label">Elapsed</span>
          <strong aria-labelledby="workout-elapsed-label" role="timer">{formatElapsed(elapsed / 1000)}</strong>
        </div>
        <label>
          Daily target
          <select disabled={busy} onChange={(event) => onChange({ targetMinutes: Number(event.target.value) })} value={timer.targetMinutes}>
            {TARGETS.map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}
          </select>
        </label>
        <button className="button workout-pause" disabled={busy} onClick={() => onChange({ paused: running })} type="button">
          {running ? "Pause workout" : "Resume workout"}
        </button>
        <button className="button button-secondary workout-reset" disabled={busy} onClick={() => {
          if (window.confirm("Reset the workout clock to zero and pause it? Your exercises and saved sets will stay unchanged.")) onChange({ reset: true });
        }} type="button">Reset workout clock</button>
      </div>
      <div className="workout-progress">
        <label htmlFor="workout-set-progress">Sets completed</label>
        <span>{completed} / {total}</span>
        <progress id="workout-set-progress" max={total} value={completed} />
      </div>
    </section>
  );
}
