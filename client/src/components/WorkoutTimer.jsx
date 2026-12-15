import { useEffect, useState } from "react";
import { apiRequest } from "../auth/api.js";
import { countdownRemaining, formatClock, readCountdown } from "../utils/workoutTime.js";
import ExerciseArt from "./ExerciseArt.jsx";

function Countdown({ durationSec, now, setNow, storageKey, timed }) {
  const limitMs = durationSec * 1000;
  const [clock, setClock] = useState(() => {
    try {
      return readCountdown(sessionStorage.getItem(storageKey), limitMs);
    } catch {
      return readCountdown(null, limitMs);
    }
  });
  const remainingMs = countdownRemaining(clock, now, limitMs);
  const running = clock.endsAt !== null && remainingMs > 0;
  const complete = remainingMs === 0;

  function update(next) {
    setClock(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The timer still works when browser storage is unavailable.
    }
  }

  function toggle() {
    const current = Date.now();
    const remaining = countdownRemaining(clock, current, limitMs);
    setNow(current);
    update(running
      ? { endsAt: null, remainingMs: remaining }
      : { endsAt: current + (remaining || limitMs), remainingMs: remaining || limitMs });
  }

  return (
    <div className="workout-countdown">
      <p id="workout-countdown-label">{timed ? "Set countdown" : "Rest countdown"}</p>
      <div aria-labelledby="workout-countdown-label" className="workout-clock" role="timer">
        {formatClock(Math.ceil(remainingMs / 1000))}
      </div>
      <div className="plan-actions">
        <button className="button button-primary" onClick={toggle} type="button">
          {running ? "Pause timer" : complete ? "Restart timer" : remainingMs < limitMs ? "Resume timer" : "Start timer"}
        </button>
        <button
          className="button button-secondary"
          disabled={!running && remainingMs === limitMs}
          onClick={() => update({ endsAt: null, remainingMs: limitMs })}
          type="button"
        >Reset timer</button>
      </div>
      <p className="workout-timer-status" role="status">
        {complete ? "Time’s up." : running ? "Timer running." : remainingMs < limitMs ? "Timer paused." : ""}
      </p>
    </div>
  );
}

export default function WorkoutTimer({ session, completedSets }) {
  const [now, setNow] = useState(Date.now);
  const selectionKey = `fittrack-current-exercise:${session.id}`;
  const [selection, setSelection] = useState(() => {
    try {
      return sessionStorage.getItem(selectionKey) ?? "";
    } catch {
      return "";
    }
  });
  const [reference, setReference] = useState(null);
  const allSets = session.exercises.flatMap((exercise) => exercise.sets);
  const remainingExercises = session.exercises.filter((exercise) => (
    exercise.sets.some((set) => !completedSets.has(set.id))
  ));
  const exercise = session.exercises.find((item) => item.id === selection)
    ?? remainingExercises[0]
    ?? session.exercises[0];
  const exerciseId = exercise?.exerciseId;
  const nextSet = exercise?.sets.find((set) => !completedSets.has(set.id));
  const timed = Boolean(exercise?.targetDurationSec && nextSet);
  const durationSec = timed ? exercise.targetDurationSec : 60;
  const storageKey = `fittrack-countdown:${session.id}:${timed ? nextSet.id : "rest"}`;
  const elapsed = Math.max(0, Math.floor((now - Date.parse(session.startedAt)) / 1000));

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  useEffect(() => {
    if (!exerciseId) return;
    const controller = new AbortController();
    apiRequest(`/exercises/${exerciseId}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setReference({ id: exerciseId, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setReference({ id: exerciseId, data: null });
      });
    return () => controller.abort();
  }, [exerciseId]);

  function selectExercise(event) {
    const id = event.target.value;
    setSelection(id);
    try {
      sessionStorage.setItem(selectionKey, id);
    } catch {
      // Keep the selection in memory when browser storage is unavailable.
    }
  }

  return (
    <section aria-labelledby="workout-timer-title" className="workout-timer">
      <div className="workout-timer-main">
        <div className="workout-timer-heading">
          <h2 id="workout-timer-title">Workout timer</h2>
          <span>{formatClock(elapsed)} elapsed</span>
        </div>
        <p>{allSets.filter((set) => completedSets.has(set.id)).length} of {allSets.length} sets saved as complete</p>
        {exercise ? (
          <div className="workout-current">
            <div className="workout-current-field">
              <label htmlFor="workout-current-exercise">Current exercise</label>
              <select id="workout-current-exercise" onChange={selectExercise} value={exercise.id}>
                {session.exercises.map((item) => <option key={item.id} value={item.id}>{item.nameSnapshot}</option>)}
              </select>
            </div>
            <a className="text-link" href={`#workout-exercise-${exercise.id}`}>
              {nextSet ? `Log set ${nextSet.position + 1} of ${exercise.sets.length}` : "View completed sets"}
            </a>
          </div>
        ) : null}
        <Countdown durationSec={durationSec} key={storageKey} now={now} setNow={setNow} storageKey={storageKey} timed={timed} />
      </div>
      {reference?.id === exerciseId && reference?.data ? (
        <ExerciseArt exercise={reference.data} key={exerciseId} variant="detail" />
      ) : null}
    </section>
  );
}
