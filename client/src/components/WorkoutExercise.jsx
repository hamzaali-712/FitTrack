import { useEffect, useState } from "react";
import { apiRequest } from "../auth/api.js";
import ExerciseArt from "./ExerciseArt.jsx";
import { WorkoutCountdown } from "./WorkoutTimer.jsx";

function ExerciseReference({ exercise }) {
  const [reference, setReference] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/exercises/${exercise.exerciseId}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setReference(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [exercise.exerciseId, retry]);

  const slug = exercise.slugSnapshot ?? reference?.slug;
  return (
    <div className="workout-reference">
      {slug || reference ? (
        <ExerciseArt exercise={{ ...reference, slug, name: exercise.nameSnapshot }} variant="detail" />
      ) : null}
      <div className="workout-instructions">
        <h3>Instructions</h3>
        {reference ? (
          <>
            <p className="exercise-content-review-note">Draft instructions awaiting qualified review.</p>
            <ol>{reference.instructions.map((step, index) => <li key={index}>{step}</li>)}</ol>
          </>
        ) : failed ? (
          <>
            <p role="status">Exercise instructions are unavailable.</p>
            <button className="button button-secondary" onClick={() => {
              setFailed(false);
              setRetry((value) => value + 1);
            }} type="button">Retry instructions</button>
          </>
        ) : <p role="status">Loading instructions…</p>}
      </div>
    </div>
  );
}

export function prescription(exercise) {
  const target = exercise.trackingType === "duration"
    ? `${exercise.targetDurationSec} sec`
    : `${exercise.targetReps} reps`;
  return `${exercise.targetSets} ${exercise.targetSets === 1 ? "set" : "sets"} × ${target}` +
    (exercise.targetWeightKg !== null ? ` · ${exercise.targetWeightKg} kg` : "");
}

function SetForm({ exercise, saved, draft, readOnly, busy, onEdit, onReset, onSave }) {
  const values = { ...saved, ...draft };
  const timed = exercise.trackingType === "duration";
  const weighted = exercise.trackingType === "reps_weight";
  const effort = timed ? "durationSec" : "reps";
  const plannedEffort = timed ? exercise.targetDurationSec : exercise.targetReps;
  const titleId = `workout-set-${saved.id}`;

  function numberField(label, name, target, max, step = "1") {
    return (
      <label>
        {label}
        <input
          disabled={readOnly || busy}
          max={max}
          min={values.completed && name !== "weightKg" ? 1 : 0}
          onChange={(event) => onEdit(saved.id, { [name]: event.target.value })}
          placeholder={target ?? undefined}
          required={!readOnly && values.completed}
          step={step}
          type="number"
          value={values[name] ?? ""}
        />
      </label>
    );
  }

  return (
    <form aria-labelledby={titleId} className="workout-set" onSubmit={(event) => {
      event.preventDefault();
      onSave(exercise, saved, values);
    }}>
      <div className="workout-set-title">
        <strong id={titleId}>Set {saved.position + 1}</strong>
        <span className={saved.completed ? "workout-set-confirmed" : ""}>
          {saved.completed ? "Complete" : "Open"}{draft ? " · Unsaved edits" : ""}
        </span>
      </div>
      {numberField(timed ? "Seconds" : "Reps", effort, plannedEffort, timed ? 7200 : 100)}
      {weighted ? numberField("Weight kg", "weightKg", exercise.targetWeightKg, 500, "any") : null}
      <label className="workout-completed">
        <input checked={values.completed} disabled={readOnly || busy} onChange={(event) => onEdit(saved.id, { completed: event.target.checked })} type="checkbox" />
        Completed
      </label>
      {!readOnly ? (
        <div className="workout-set-actions">
          <button className="button button-secondary" disabled={busy || saved.completed} onClick={() => onEdit(saved.id, {
            [effort]: plannedEffort,
            ...(weighted && exercise.targetWeightKg !== null ? { weightKg: exercise.targetWeightKg } : {}),
          })} type="button">Use targets</button>
          <button className="button button-primary" disabled={busy} type="submit">Save set</button>
          {draft ? <button className="button button-secondary" disabled={busy} onClick={() => onReset(saved.id)} type="button">Reset edits</button> : null}
        </div>
      ) : null}
      {draft ? (
        <small className="workout-confirmed-values">Saved values · {saved[effort] ?? "—"} {timed ? "sec" : "reps"}{weighted ? ` · ${saved.weightKg ?? "—"} kg` : ""}</small>
      ) : null}
    </form>
  );
}

export default function WorkoutExercise({ exercise, sessionId, drafts, readOnly, busy, onEdit, onReset, onSave, headingRef }) {
  const nextSet = exercise.sets.find((set) => !set.completed);
  const timed = Boolean(exercise.targetDurationSec && nextSet);
  const countdownKey = `fittrack-countdown:${sessionId}:${timed ? nextSet.id : "rest"}`;
  return (
    <article aria-labelledby="workout-exercise-title" className="workout-exercise">
      <div className="workout-exercise-heading">
        <h2 id="workout-exercise-title" ref={headingRef} tabIndex={-1}>{exercise.nameSnapshot}</h2>
        <p>{prescription(exercise)}</p>
      </div>
      <ExerciseReference exercise={exercise} />
      {!readOnly ? <WorkoutCountdown durationSec={timed ? exercise.targetDurationSec : 60} key={countdownKey} storageKey={countdownKey} timed={timed} /> : null}
      <div className="workout-set-list">
        <h3>Performed sets</h3>
        {exercise.sets.map((set) => (
          <SetForm busy={busy} draft={readOnly ? null : drafts[set.id]} exercise={exercise} key={set.id} onEdit={onEdit} onReset={onReset} onSave={onSave} readOnly={readOnly} saved={set} />
        ))}
      </div>
    </article>
  );
}
