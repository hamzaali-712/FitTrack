import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, getCsrfToken } from "../auth/api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import WorkoutExercise, { prescription } from "../components/WorkoutExercise.jsx";
import WorkoutTimer from "../components/WorkoutTimer.jsx";
import { rememberTarget } from "../utils/workoutTime.js";

function withClockAnchor(session) {
  return session.timer ? { ...session, timer: { ...session.timer, receivedAt: Date.now() } } : session;
}

function selectedExercise(sessionId) {
  try {
    return sessionStorage.getItem(`fittrack-current-exercise:${sessionId}`);
  } catch {
    return null;
  }
}

function numericValue(value) {
  return value == null || value === "" ? null : Number(value);
}

export function WorkoutPage() {
  const { sessionId } = useParams();
  return <WorkoutSession key={sessionId} sessionId={sessionId} />;
}

function WorkoutSession({ sessionId }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [mustRefresh, setMustRefresh] = useState(false);
  const [drafts, setDrafts] = useState({});
  const [selection, setSelection] = useState(() => selectedExercise(sessionId));
  const mutation = useRef(false);
  const workoutHeading = useRef(null);
  const exerciseHeading = useRef(null);
  const moveFocus = useRef(false);
  const readOnly = session?.status !== "in_progress";
  const exercises = session?.exercises ?? [];
  const sets = exercises.flatMap((item) => item.sets);
  const complete = sets.filter((set) => set.completed).length;
  const exercise = exercises.find((item) => item.id === selection)
    ?? exercises.find((item) => item.sets.some((set) => !set.completed))
    ?? exercises[0];
  const index = exercises.indexOf(exercise);
  const busy = pending || mustRefresh;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/sessions/${sessionId}`, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        if (!result) setError("No active workout is in progress.");
        else if (sessionId === "active") navigate(`/workout/${result.id}`, { replace: true });
        else setSession(withClockAnchor(result));
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message || "We could not load this workout.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [navigate, retry, sessionId]);

  useEffect(() => {
    if (session?.id) workoutHeading.current?.focus({ preventScroll: true });
  }, [session?.id, session?.status]);

  useEffect(() => {
    if (moveFocus.current) {
      exerciseHeading.current?.focus();
      moveFocus.current = false;
    }
  }, [exercise?.id]);

  function selectExercise(id, focusHeading = false) {
    if (id === exercise?.id) {
      if (focusHeading) exerciseHeading.current?.focus();
    } else {
      moveFocus.current = focusHeading;
    }
    setSelection(id);
    try {
      sessionStorage.setItem(`fittrack-current-exercise:${sessionId}`, id);
    } catch {
      // The selection can still be changed in memory.
    }
  }

  function editSet(id, changes) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...changes } }));
  }

  function clearDraft(id) {
    setDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function refreshConfirmed() {
    const latest = await apiRequest(`/sessions/${sessionId}`);
    setSession(withClockAnchor(latest));
    setMustRefresh(false);
    return latest;
  }

  async function syncWorkout() {
    if (mutation.current) return;
    mutation.current = true;
    setPending(true);
    try {
      await refreshConfirmed();
      setError("");
      setNotice("Workout synced. Review any unsaved set edits before saving.");
    } catch {
      setError("We could not sync the workout. Try again when your connection is available.");
    } finally {
      mutation.current = false;
      setPending(false);
    }
  }

  async function mutate(path, method, changes, apply, reconcile) {
    if (mutation.current || readOnly || mustRefresh) return;
    mutation.current = true;
    setPending(true);
    setError("");
    setNotice("");
    try {
      const csrfToken = await getCsrfToken();
      const result = await apiRequest(`/sessions/${sessionId}/${path}`, {
        method, csrfToken, body: { ...changes, version: session.version },
      });
      apply(result);
    } catch (requestError) {
      if (requestError.status === 409 || !requestError.status || requestError.status >= 500) {
        try {
          const latest = await refreshConfirmed();
          if (!reconcile?.(latest)) {
            setError(requestError.status === 409
              ? "This workout changed in another tab. Review the current values and try again."
              : `${requestError.message || "The update could not be confirmed."} Workout synced. Try again.`);
          }
        } catch {
          setMustRefresh(true);
          setError("We could not confirm this update. Sync the workout before trying again.");
        }
      } else {
        const detail = requestError.fieldErrors?.map(({ message }) => message).join(" ");
        setError(detail || requestError.message || "We could not save this change.");
      }
    } finally {
      mutation.current = false;
      setPending(false);
    }
  }

  function saveSet(item, saved, draft) {
    if (mutation.current || readOnly || mustRefresh) return;
    selectExercise(item.id);
    const changes = {
      reps: numericValue(draft.reps),
      weightKg: numericValue(draft.weightKg),
      durationSec: numericValue(draft.durationSec),
      completed: draft.completed,
    };
    function confirmSave() {
      clearDraft(saved.id);
      setNotice(`${item.nameSnapshot}, set ${saved.position + 1} saved.`);
    }
    return mutate(`sets/${saved.id}`, "PATCH", changes, ({ set, version }) => {
      setSession((current) => ({
        ...current,
        version,
        exercises: current.exercises.map((candidate) => candidate.id === item.id ? {
          ...candidate,
          sets: candidate.sets.map((entry) => entry.id === set.id ? set : entry),
        } : candidate),
      }));
      confirmSave();
    }, (latest) => {
      const confirmed = latest.exercises.find(({ id }) => id === item.id)?.sets.find(({ id }) => id === saved.id);
      if (!confirmed || !Object.entries(changes).every(([key, value]) => confirmed[key] === value)) return false;
      confirmSave();
      return true;
    });
  }

  function changeTimer(changes) {
    function confirmTarget() {
      if (changes.reset) setNotice("Workout clock reset. Your saved sets are unchanged.");
      if (changes.targetMinutes !== undefined) {
        rememberTarget(user.id, changes.targetMinutes);
        setNotice(`Daily target set to ${changes.targetMinutes} minutes.`);
      }
    }
    return mutate("timer", "PATCH", changes, (result) => {
      setSession((current) => withClockAnchor({ ...current, ...result }));
      confirmTarget();
    }, (latest) => {
      if (!latest.timer) return false;
      const matched = changes.reset ? latest.timer.elapsedMs === 0 && !latest.timer.runningSince : changes.paused === undefined
        ? latest.timer.targetMinutes === changes.targetMinutes
        : changes.paused === !latest.timer.runningSince;
      if (matched) confirmTarget();
      return matched;
    });
  }

  function finish(action) {
    const abandoning = action === "abandon";
    const status = abandoning ? "abandoned" : "completed";
    const hasDrafts = Object.keys(drafts).length > 0;
    if (abandoning && !window.confirm("Abandon this workout? Saved sets will remain in the abandoned record.")) return;
    if (!abandoning && hasDrafts && !window.confirm("Complete this workout with only the sets you’ve saved? Unsaved edits will be discarded.")) return;
    return mutate(action, "POST", {}, (result) => {
      setSession((current) => ({ ...current, ...result, timer: undefined }));
    }, (latest) => latest.status === status);
  }

  return (
    <main className="application-page">
      <section className="library-content workout-page">
        <Link className="text-link exercise-back-link" to={session ? `/plans/${session.sourcePlanId}` : "/plans"}>
          {session ? "← Back to workout plan" : "← Back to plans"}
        </Link>
        {loading ? <p className="account-status" role="status">Loading workout…</p> : null}
        {session ? (
          <header className="workout-heading">
            <div>
              <p className="eyebrow">{readOnly ? `Workout ${session.status}` : "Workout in progress"}</p>
              <h1 ref={workoutHeading} tabIndex={-1}>{session.planNameSnapshot}</h1>
              <p>{session.dayLabelSnapshot} · {exercises.length} {exercises.length === 1 ? "exercise" : "exercises"}</p>
            </div>
            {readOnly ? <Link className="button button-primary" to={`/history/${session.id}`}>View workout history</Link> : null}
          </header>
        ) : null}
        {error ? <p className="account-error" role="alert">{error}</p> : null}
        {notice ? <p className="account-status" role="status">{notice}</p> : null}
        {!session && !loading && error ? (
          <button className="button button-secondary" onClick={() => {
            setLoading(true);
            setError("");
            setRetry((value) => value + 1);
          }} type="button">Retry workout</button>
        ) : null}
        {mustRefresh ? <button className="button button-secondary" disabled={pending} onClick={syncWorkout} type="button">Sync workout</button> : null}
        {session && exercise ? (
          <div className="workout-layout">
            <div className="workout-overview">
              {!readOnly ? <WorkoutTimer busy={busy} completed={complete} onChange={changeTimer} timer={session.timer} total={sets.length} /> : null}
              <nav aria-label="Workout exercises" className="workout-queue">
                <h2>Exercises</h2>
                <ol>
                  {exercises.map((item) => {
                    const done = item.sets.filter((set) => set.completed).length;
                    return (
                      <li key={item.id}>
                        <button aria-current={item.id === exercise.id ? "step" : undefined} onClick={() => selectExercise(item.id, true)} type="button">
                          <span><strong>{item.nameSnapshot}</strong><small>{prescription(item)}</small></span>
                          <span className={done === item.sets.length ? "workout-set-confirmed" : ""}>
                            {done === item.sets.length ? "Complete" : `${done}/${item.sets.length}`}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </div>
            <div className="workout-focus">
              <div aria-label="Move between exercises" className="workout-stepper" role="group">
                <button className="button button-secondary" disabled={index === 0} onClick={() => selectExercise(exercises[index - 1].id, true)} type="button">← Previous</button>
                <span>Exercise {index + 1} of {exercises.length}</span>
                <button className="button button-secondary" disabled={index === exercises.length - 1} onClick={() => selectExercise(exercises[index + 1].id, true)} type="button">Next →</button>
              </div>
              <WorkoutExercise busy={busy} drafts={drafts} exercise={exercise} headingRef={exerciseHeading} key={exercise.id} onEdit={editSet} onReset={clearDraft} onSave={saveSet} readOnly={readOnly} sessionId={sessionId} />
              {!readOnly ? (
                <div className="workout-finish">
                  <p>{complete ? `${complete} of ${sets.length} sets completed.` : "Save at least one completed set to finish."}</p>
                  <div className="plan-actions">
                    <button className="button button-secondary" disabled={busy} onClick={() => finish("abandon")} type="button">Abandon</button>
                    <button className="button button-primary" disabled={busy || !complete} onClick={() => finish("complete")} type="button">Complete workout</button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
