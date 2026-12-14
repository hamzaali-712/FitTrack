import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest } from "../auth/api.js";
import { getCsrfToken } from "../auth/api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { randomUUID } from "../utils/randomUUID.js";

function ApplicationHeader({ active = "" }) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  async function handleSignOut() {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("We could not confirm sign out. Please try again.");
    }
  }

  return (
    <header className="application-header">
      <Link aria-label="FitTrack home" className="wordmark" to="/">
        <span aria-hidden="true" className="wordmark-mark"><span /><span /><span /></span>
        <span>FitTrack</span>
      </Link>
      <nav aria-label="Account navigation" className="application-nav">
        <Link aria-current={active === "exercises" ? "page" : undefined} to="/exercises">
          Exercise library
        </Link>
        <Link aria-current={active === "plans" ? "page" : undefined} to="/plans">
          Plans
        </Link>
        <Link aria-current={active === "history" ? "page" : undefined} to="/history">History</Link>
        <Link to="/profile">Profile</Link>
        <span className="application-user">{user.name}</span>
        <button className="button button-secondary" onClick={handleSignOut} type="button">
          Sign out
        </button>
      </nav>
      {logoutError ? <p className="account-error" role="alert">{logoutError}</p> : null}
    </header>
  );
}

function emptyPlan() {
  return {
    name: "",
    description: "",
    days: [{
      label: "Workout Day",
      weekday: null,
      exercises: [],
    }],
  };
}

export function PlansPage() {
  const [plans, setPlans] = useState(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(emptyPlan());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const addExerciseId = searchParams.get("addExerciseId");

  async function loadPlans() {
    setError("");
    try {
      const result = await apiRequest("/plans?sort=updated_desc&limit=20");
      setPlans(result);
    } catch (requestError) {
      setError(requestError.message || "We could not load your plans.");
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  async function createPlan(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const csrfToken = await getCsrfToken();
      const result = await apiRequest("/plans", {
        method: "POST",
        body: draft,
        csrfToken,
        idempotencyKey: randomUUID(),
      });
      navigate(`/plans/${result.id}`);
    } catch (requestError) {
      setError(requestError.message || "We could not create the plan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="application-page">
      <ApplicationHeader active="plans" />
      <section className="library-content">
        <div className="plans-heading">
          <div>
            <p className="eyebrow">Your routines</p>
            <h1>Workout plans</h1>
          </div>
          <button
            className="button button-primary"
            onClick={() => setCreating((value) => !value)}
            type="button"
          >
            {creating ? "Cancel" : "Create plan"}
          </button>
        </div>
        {error ? <p className="account-error" role="alert">{error}</p> : null}
        {creating ? (
          <form className="plan-create-card" onSubmit={createPlan}>
            <label htmlFor="plan-name">
              Plan name
              <input
                id="plan-name"
                maxLength="80"
                minLength="2"
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                required
                value={draft.name}
              />
            </label>
            <label htmlFor="plan-description">
              Description
              <textarea
                id="plan-description"
                maxLength="500"
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                value={draft.description}
              />
            </label>
            <label htmlFor="plan-day-label">
              First workout day
              <input
                id="plan-day-label"
                maxLength="50"
                onChange={(event) => setDraft({
                  ...draft,
                  days: [{ ...draft.days[0], label: event.target.value }],
                })}
                value={draft.days[0].label}
              />
            </label>
            <button className="button button-primary" disabled={saving} type="submit">
              {saving ? "Saving…" : "Create and edit"}
            </button>
          </form>
        ) : null}
        {!plans ? (
          <p aria-live="polite" className="account-status">Loading plans…</p>
        ) : plans.data.length ? (
          <div className="plans-grid">
            {plans.data.map((plan) => (
              <article className="plan-card" key={plan.id}>
                <p className="plan-card-meta">{plan.dayCount} {plan.dayCount === 1 ? "day" : "days"}</p>
                <h2><Link to={`/plans/${plan.id}`}>{plan.name}</Link></h2>
                <p>Updated {new Date(plan.updatedAt).toLocaleDateString()}</p>
                <Link
                  className="button button-secondary"
                  to={`/plans/${plan.id}${addExerciseId ? `?addExerciseId=${encodeURIComponent(addExerciseId)}` : ""}`}
                >
                  Open plan
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="exercise-empty">
            <h2>No workout plans yet</h2>
            <p>Create a plan, then add catalog exercises and targets.</p>
          </div>
        )}
      </section>
    </main>
  );
}

async function loadExerciseCatalog(signal) {
  const all = [];
  for (let page = 1; page <= 20; page += 1) {
    const response = await apiRequest(`/exercises?limit=50&page=${page}`, { signal });
    all.push(...response.data);
    if (!response.meta.hasNextPage) break;
  }
  return all;
}

export function PlanDetailPage() {
  const { planId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedExerciseId = searchParams.get("addExerciseId");
  const [plan, setPlan] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [pickerDayId, setPickerDayId] = useState(null);
  const [exerciseQuery, setExerciseQuery] = useState("");
  const [exerciseGroup, setExerciseGroup] = useState("all");
  const [conflict, setConflict] = useState(null);
  const navigate = useNavigate();

  const groups = [...new Set(catalog.map((entry) => entry.primaryMuscleGroup))].sort();
  const search = exerciseQuery.trim().toLocaleLowerCase();
  const matches = catalog.filter((entry) => (
    (exerciseGroup === "all" || entry.primaryMuscleGroup === exerciseGroup) &&
    (!search || [entry.name, entry.primaryMuscleGroup, entry.equipment, entry.difficulty]
      .some((field) => String(field ?? "").toLocaleLowerCase().includes(search)))
  ));

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiRequest(`/plans/${planId}`, { signal: controller.signal }),
      loadExerciseCatalog(controller.signal),
    ])
      .then(([planResult, catalogResult]) => {
        setCatalog(catalogResult);
        if (requestedExerciseId) {
          const exercise = catalogResult.find((item) => item.id === requestedExerciseId);
          if (exercise) {
            const next = {
              ...planResult,
              days: planResult.days.map((day, index) =>
                index === 0
                  ? {
                      ...day,
                      exercises: [
                        ...day.exercises,
                        {
                          exerciseId: exercise.id,
                          position: day.exercises.length,
                          targetSets: 3,
                          targetReps: exercise.trackingType === "duration" ? null : 10,
                          targetDurationSec: exercise.trackingType === "duration" ? 60 : null,
                          targetWeightKg: exercise.trackingType === "reps_weight" ? 0 : null,
                        },
                      ],
                    }
                  : day,
              ),
            };
            setPlan(next);
            setNotice("Exercise added locally. Save the plan to confirm it on the server.");
          } else {
            setPlan(planResult);
          }
        } else {
          setPlan(planResult);
        }
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "We could not load this plan.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [planId, requestedExerciseId]);

  function updateDay(dayId, changes) {
    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => day.id === dayId ? { ...day, ...changes } : day),
    }));
  }

  function addExercise(dayId, exercise) {
    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== dayId || day.exercises.length >= 20 ||
            day.exercises.some((entry) => entry.exerciseId === exercise.id)) return day;
        return {
          ...day,
          exercises: [...day.exercises, {
            exerciseId: exercise.id,
            position: day.exercises.length,
            targetSets: 3,
            targetReps: exercise.trackingType === "duration" ? null : 10,
            targetDurationSec: exercise.trackingType === "duration" ? 60 : null,
            targetWeightKg: exercise.trackingType === "reps_weight" ? 0 : null,
          }],
        };
      }),
    }));
    setNotice(`${exercise.name} added locally. Save your plan to keep the change.`);
  }

  function moveExercise(dayId, position, offset) {
    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== dayId) return day;
        const entries = [...day.exercises].sort((a, b) => a.position - b.position);
        const index = entries.findIndex((item) => item.position === position);
        const next = index + offset;
        if (index < 0 || next < 0 || next >= entries.length) return day;
        [entries[index], entries[next]] = [entries[next], entries[index]];
        return { ...day, exercises: entries.map((item, i) => ({ ...item, position: i })) };
      }),
    }));
    setNotice("Exercise order changed locally. Save the plan to keep the change.");
  }

  function removeExercise(dayId, position) {
    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== dayId) return day;
        return {
          ...day,
          exercises: day.exercises
            .filter((exercise) => exercise.position !== position)
            .map((exercise, index) => ({ ...exercise, position: index })),
        };
      }),
    }));
  }

  async function savePlan() {
    setSaving(true);
    setError("");
    try {
      const csrfToken = await getCsrfToken();
      const result = await apiRequest(`/plans/${planId}`, {
        method: "PATCH",
        body: {
          version: plan.version,
          name: plan.name,
          description: plan.description,
          days: plan.days,
        },
        csrfToken,
      });
      setPlan(result);
      setConflict(null);
      setNotice("Plan saved successfully.");
    } catch (requestError) {
      if (requestError.code === "VERSION_CONFLICT") {
        try {
          const latest = await apiRequest(`/plans/${planId}`);
          setConflict({ latest });
          setError("This plan was updated elsewhere. Choose how to reconcile your unsaved edits.");
        } catch (reloadError) {
          setError(reloadError.message || "The plan changed. Your edits are still here; refresh to compare versions.");
        }
      } else {
        setError(requestError.message || "We could not save this plan.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function startDay(dayId) {
    setSaving(true);
    setError("");
    try {
      const csrfToken = await getCsrfToken();
      const result = await apiRequest("/sessions", {
        method: "POST",
        body: { planId, dayId },
        csrfToken,
        idempotencyKey: randomUUID(),
      });
      navigate(`/workout/${result.id}`);
    } catch (requestError) {
      setError(requestError.message || "We could not start this workout.");
    } finally {
      setSaving(false);
    }
  }

  async function archivePlan() {
    if (!window.confirm("Archive this plan? Its existing completed session history will remain available.")) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const csrfToken = await getCsrfToken();
      await apiRequest(`/plans/${planId}`, { method: "DELETE", csrfToken });
      navigate("/plans", { replace: true });
    } catch (requestError) {
      setError(requestError.message || "We could not archive this plan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="application-page">
      <ApplicationHeader active="plans" />
      <section className="library-content">
        <Link className="text-link exercise-back-link" to="/plans">← Back to plans</Link>
        {loading ? (
          <p aria-live="polite" className="account-status">Loading plan…</p>
        ) : plan ? (
          <>
            {error ? <p className="account-error" role="alert">{error}</p> : null}
            {notice ? <p className="account-status" role="status">{notice}</p> : null}
            {conflict ? (
              <section className="plan-version-conflict" aria-labelledby="plan-conflict-heading">
                <h2 id="plan-conflict-heading">Review changes from another tab</h2>
                <p>
                  Your editor is on version {plan.version}; the server has version {conflict.latest.version}.
                  Loading the latest plan discards your local edits. Keeping your edits will replace
                  newer remote changes when you next save.
                </p>
                <div className="plan-conflict-comparison">
                  <p><strong>Latest saved:</strong> {conflict.latest.name} · {conflict.latest.days.reduce((sum, day) => sum + day.exercises.length, 0)} exercises</p>
                  <p><strong>Your draft:</strong> {plan.name} · {plan.days.reduce((sum, day) => sum + day.exercises.length, 0)} exercises</p>
                </div>
                <div className="plan-actions">
                  <button type="button" className="button button-secondary" onClick={() => {
                    setPlan(conflict.latest);
                    setConflict(null);
                    setError("");
                    setNotice("Latest server plan loaded.");
                  }}>Discard my draft and load latest</button>
                  <button type="button" className="button button-primary" onClick={() => {
                    setPlan((current) => ({ ...current, version: conflict.latest.version }));
                    setConflict(null);
                    setError("");
                    setNotice("Your draft is retained against the latest version. Review it before saving.");
                  }}>Keep my draft for review</button>
                </div>
              </section>
            ) : null}
            <div className="plan-detail-heading">
              <label htmlFor="plan-detail-name">
                Plan name
                <input
                  id="plan-detail-name"
                  maxLength="80"
                  onChange={(event) => setPlan({ ...plan, name: event.target.value })}
                  value={plan.name}
                />
              </label>
              <div className="plan-actions">
                <button className="button button-secondary" disabled={saving} onClick={archivePlan} type="button">
                  Archive
                </button>
                <button className="button button-primary" disabled={saving} onClick={savePlan} type="button">
                  {saving ? "Saving…" : "Save plan"}
                </button>
              </div>
            </div>
            <label className="plan-description-field" htmlFor="plan-detail-description">
              Description
              <textarea
                id="plan-detail-description"
                maxLength="500"
                onChange={(event) => setPlan({ ...plan, description: event.target.value })}
                value={plan.description}
              />
            </label>
            <div className="plan-days">
              {plan.days.map((day) => (
                <article className="plan-day" key={day.id}>
                  <div className="plan-day-heading">
                    <label htmlFor={`day-${day.id}`}>
                      Day name
                      <input
                        id={`day-${day.id}`}
                        maxLength="50"
                        onChange={(event) => updateDay(day.id, { label: event.target.value })}
                        value={day.label}
                      />
                    </label>
                    <button
                      aria-expanded={pickerDayId === day.id}
                      aria-controls={`exercise-picker-${day.id}`}
                      className="button button-secondary"
                      onClick={() => {
                        setPickerDayId((current) => current === day.id ? null : day.id);
                        setExerciseQuery("");
                        setExerciseGroup("all");
                      }}
                      type="button"
                    >
                      {pickerDayId === day.id ? "Close exercise picker" : "Choose exercises"}
                    </button>
                    <button
                      className="button button-primary"
                      disabled={saving || day.exercises.length === 0}
                      onClick={() => startDay(day.id)}
                      type="button"
                    >
                      Start workout
                    </button>
                  </div>
                  {pickerDayId === day.id ? (
                    <section
                      aria-label={`Choose exercises for ${day.label}`}
                      className="plan-exercise-picker"
                      id={`exercise-picker-${day.id}`}
                    >
                      <div className="plan-picker-filters">
                        <label>
                          Search exercises
                          <input
                            autoComplete="off"
                            onChange={(event) => setExerciseQuery(event.target.value)}
                            placeholder="e.g. chest press, squat, dumbbell"
                            type="search"
                            value={exerciseQuery}
                          />
                        </label>
                        <label>
                          Muscle group
                          <select onChange={(event) => setExerciseGroup(event.target.value)} value={exerciseGroup}>
                            <option value="all">All muscle groups</option>
                            {groups.map((group) => <option key={group} value={group}>{group.replaceAll("_", " ")}</option>)}
                          </select>
                        </label>
                      </div>
                      <p className="plan-picker-count" aria-live="polite">
                        {matches.length} matching exercise{matches.length === 1 ? "" : "s"}.
                        Up to 20 exercises per workout day.
                      </p>
                      <div className="plan-picker-results">
                        {matches.map((exercise) => {
                          const alreadyAdded = day.exercises.some((entry) => entry.exerciseId === exercise.id);
                          return (
                            <div className="plan-picker-result" key={exercise.id}>
                              <div>
                                <strong>{exercise.name}</strong>
                                <span>{exercise.primaryMuscleGroup.replaceAll("_", " ")} · {exercise.equipment.replaceAll("_", " ")}</span>
                              </div>
                              <button
                                className="button button-secondary"
                                disabled={alreadyAdded || day.exercises.length >= 20}
                                onClick={() => addExercise(day.id, exercise)}
                                type="button"
                              >{alreadyAdded ? "Added" : "Add"}</button>
                            </div>
                          );
                        })}
                        {!matches.length ? <p>No matching exercises. Try another muscle group or search.</p> : null}
                      </div>
                    </section>
                  ) : null}
                  {day.exercises.length ? (
                    <div className="plan-exercise-list">
                      {day.exercises.map((entry) => {
                        const exercise = catalog.find((item) => item.id === entry.exerciseId);
                        return (
                          <article className="plan-exercise-row" key={entry.id ?? `${day.id}-${entry.position}`}>
                            <div>
                              <strong>{exercise?.name ?? "Catalog exercise"}</strong>
                              <span>{exercise?.trackingType.replaceAll("_", " ") ?? "Loading tracking type"}</span>
                              <div className="plan-reorder-controls" aria-label={`Reorder ${exercise?.name ?? "exercise"}`}>
                                <button
                                  aria-label={`Move ${exercise?.name ?? "exercise"} up`}
                                  className="button button-secondary"
                                  disabled={saving || entry.position === 0}
                                  onClick={() => moveExercise(day.id, entry.position, -1)}
                                  type="button"
                                >↑ Up</button>
                                <button
                                  aria-label={`Move ${exercise?.name ?? "exercise"} down`}
                                  className="button button-secondary"
                                  disabled={saving || entry.position === day.exercises.length - 1}
                                  onClick={() => moveExercise(day.id, entry.position, 1)}
                                  type="button"
                                >↓ Down</button>
                              </div>
                            </div>
                            <label>
                              Sets
                              <input
                                min="1"
                                max="12"
                                onChange={(event) => setPlan((current) => ({
                                  ...current,
                                  days: current.days.map((item) => item.id === day.id
                                    ? {
                                        ...item,
                                        exercises: item.exercises.map((candidate) => candidate.position === entry.position
                                          ? { ...candidate, targetSets: Number(event.target.value) }
                                          : candidate),
                                      }
                                    : item),
                                }))}
                                type="number"
                                value={entry.targetSets}
                              />
                            </label>
                            {exercise?.trackingType !== "duration" ? (
                              <label>
                                Reps
                                <input
                                  min="1"
                                  max="100"
                                  onChange={(event) => setPlan((current) => ({
                                    ...current,
                                    days: current.days.map((item) => item.id === day.id
                                      ? {
                                          ...item,
                                          exercises: item.exercises.map((candidate) => candidate.position === entry.position
                                            ? { ...candidate, targetReps: Number(event.target.value) }
                                            : candidate),
                                        }
                                      : item),
                                  }))}
                                  type="number"
                                  value={entry.targetReps ?? ""}
                                />
                              </label>
                            ) : (
                              <label>
                                Seconds
                                <input
                                  min="1"
                                  max="7200"
                                  onChange={(event) => setPlan((current) => ({
                                    ...current,
                                    days: current.days.map((item) => item.id === day.id
                                      ? {
                                          ...item,
                                          exercises: item.exercises.map((candidate) => candidate.position === entry.position
                                            ? { ...candidate, targetDurationSec: Number(event.target.value) }
                                            : candidate),
                                        }
                                      : item),
                                  }))}
                                  type="number"
                                  value={entry.targetDurationSec ?? ""}
                                />
                              </label>
                            )}
                            {exercise?.trackingType === "reps_weight" ? (
                              <label>
                                Weight kg
                                <input
                                  min="0"
                                  max="500"
                                  step="0.5"
                                  onChange={(event) => setPlan((current) => ({
                                    ...current,
                                    days: current.days.map((item) => item.id === day.id
                                      ? {
                                          ...item,
                                          exercises: item.exercises.map((candidate) => candidate.position === entry.position
                                            ? { ...candidate, targetWeightKg: Number(event.target.value) }
                                            : candidate),
                                        }
                                      : item),
                                  }))}
                                  type="number"
                                  value={entry.targetWeightKg ?? ""}
                                />
                              </label>
                            ) : null}
                            <button
                              aria-label={`Remove ${exercise?.name ?? "exercise"} from ${day.label}`}
                              className="button button-secondary"
                              onClick={() => removeExercise(day.id, entry.position)}
                              type="button"
                            >
                              Remove
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="plan-empty-day">No exercises yet. Add an exercise to this workout day.</p>
                  )}
                </article>
              ))}
            </div>
          </>
        ) : <p className="account-error" role="alert">{error || "The requested plan is unavailable."}</p>}
      </section>
    </main>
  );
}
