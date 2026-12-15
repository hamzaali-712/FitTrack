import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiRequest, getCsrfToken } from "../auth/api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import ExerciseArt from "../components/ExerciseArt.jsx";
import { randomUUID } from "../utils/randomUUID.js";
import { startWorkout } from "../utils/startWorkout.js";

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
  const exerciseQuery = addExerciseId ? `?addExerciseId=${encodeURIComponent(addExerciseId)}` : "";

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
      navigate(`/plans/${result.id}${exerciseQuery}`);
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
                <h2><Link to={`/plans/${plan.id}${exerciseQuery}`}>{plan.name}</Link></h2>
                <p>Updated {new Date(plan.updatedAt).toLocaleDateString()}</p>
                <Link
                  className="button button-secondary"
                  to={`/plans/${plan.id}${exerciseQuery}`}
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
  for (let page = 1; ; page += 1) {
    const response = await apiRequest(`/exercises?limit=50&page=${page}`, { signal });
    all.push(...response.data);
    if (!response.meta.hasNextPage) return all;
  }
}

const MAX_DAY_EXERCISES = 20;
const PLAN_FIELDS = { name: "plan name", description: "description", days: "workout days" };

function hasExercise(day, exerciseId) {
  return day.exercises.some((entry) => entry.exerciseId === exerciseId);
}

function appendExercise(day, exercise) {
  if (hasExercise(day, exercise.id) || day.exercises.length >= MAX_DAY_EXERCISES) return day;
  return {
    ...day,
    exercises: [...day.exercises, {
      exerciseId: exercise.id,
      position: day.exercises.length,
      targetSets: 3,
      targetReps: exercise.trackingType === "duration" ? null : 10,
      targetDurationSec: exercise.trackingType === "duration" ? 60 : null,
      targetWeightKg: null,
    }],
  };
}

function changedPlanFields(base, draft) {
  return Object.keys(PLAN_FIELDS).filter((field) =>
    JSON.stringify(base[field]) !== JSON.stringify(draft[field]));
}

function daysForSave(days, savedDays) {
  return days.map((day) => {
    const savedDay = savedDays.find((item) => item.id === day.id);
    const savedEntryIds = new Set(savedDay?.exercises.map((entry) => entry.id));
    // The API assigns new IDs to items restored after a concurrent deletion.
    return {
      ...day,
      id: savedDay?.id,
      exercises: day.exercises.map((entry) => savedEntryIds.has(entry.id)
        ? entry
        : { ...entry, id: undefined }),
    };
  });
}

function PlanConflictSummary({ label, plan, catalog }) {
  return (
    <details>
      <summary>{label} · {plan.name}</summary>
      {plan.description ? <p>{plan.description}</p> : null}
      {plan.days.map((day) => (
        <div key={day.id}>
          <strong>{day.label}</strong>
          {day.exercises.length ? (
            <ol>
              {day.exercises.map((entry) => {
                const exercise = catalog.find((item) => item.id === entry.exerciseId);
                const target = entry.targetDurationSec === null
                  ? `${entry.targetReps} reps`
                  : `${entry.targetDurationSec} sec`;
                return (
                  <li key={entry.id ?? entry.exerciseId}>
                    {exercise?.name ?? "Catalog exercise"} · {entry.targetSets} sets × {target}
                    {entry.targetWeightKg === null ? "" : ` · ${entry.targetWeightKg} kg`}
                  </li>
                );
              })}
            </ol>
          ) : <p>No exercises</p>}
        </div>
      ))}
    </details>
  );
}

export function PlanDetailPage() {
  const { planId } = useParams();
  return <PlanEditor key={planId} planId={planId} />;
}

function PlanEditor({ planId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedExerciseId = searchParams.get("addExerciseId");
  const [plan, setPlan] = useState(null);
  const [savedPlan, setSavedPlan] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [pickerDayId, setPickerDayId] = useState(null);
  const [exerciseQuery, setExerciseQuery] = useState("");
  const [exerciseGroup, setExerciseGroup] = useState("all");
  const [conflict, setConflict] = useState(null);
  const [activeWorkout, setActiveWorkout] = useState(false);
  const pickerSearch = useRef(null);
  const conflictHeading = useRef(null);
  const reviewingConflict = Boolean(conflict);
  const navigate = useNavigate();
  const latestPlan = conflict?.latest;
  const editorLocked = saving || reviewingConflict;

  useEffect(() => {
    if (pickerDayId) pickerSearch.current?.focus();
  }, [pickerDayId]);

  useEffect(() => {
    if (reviewingConflict) conflictHeading.current?.focus();
  }, [reviewingConflict]);

  const localFields = plan && savedPlan ? changedPlanFields(savedPlan, plan) : [];
  const remoteFields = latestPlan ? changedPlanFields(savedPlan, latestPlan) : [];
  const overlappingFields = localFields.filter((field) => remoteFields.includes(field) &&
    JSON.stringify(plan[field]) !== JSON.stringify(latestPlan[field]));
  const groups = [...new Set(catalog.map((entry) => entry.primaryMuscleGroup))].sort();
  const search = exerciseQuery.trim().replaceAll("_", " ").toLocaleLowerCase();
  const matches = catalog.filter((entry) => (
    (exerciseGroup === "all" || entry.primaryMuscleGroup === exerciseGroup) &&
    (!search || [entry.name, entry.primaryMuscleGroup, ...entry.equipment, entry.difficulty]
      .some((field) => field.replaceAll("_", " ").toLocaleLowerCase().includes(search)))
  ));

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiRequest(`/plans/${planId}`, { signal: controller.signal }),
      loadExerciseCatalog(controller.signal),
    ])
      .then(([planResult, catalogResult]) => {
        if (controller.signal.aborted) return;
        setCatalog(catalogResult);
        setPlan(planResult);
        setSavedPlan(planResult);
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
  }, [planId]);

  useEffect(() => {
    if (!savedPlan || !requestedExerciseId) return;
    const exercise = catalog.find((item) => item.id === requestedExerciseId);
    const day = savedPlan.days[0];
    if (!exercise) {
      setNotice("This exercise is unavailable in the catalog.");
    } else if (hasExercise(day, exercise.id)) {
      setNotice(`${exercise.name} is already on ${day.label}.`);
    } else if (day.exercises.length >= MAX_DAY_EXERCISES) {
      setNotice(`${day.label} already has ${MAX_DAY_EXERCISES} exercises.`);
    } else {
      setPlan((current) => ({
        ...current,
        days: current.days.map((item, index) => index === 0 ? appendExercise(item, exercise) : item),
      }));
      setNotice(`${exercise.name} added locally. Save your plan to keep the change.`);
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("addExerciseId");
    setSearchParams(nextParams, { replace: true });
  }, [catalog, requestedExerciseId, savedPlan, searchParams, setSearchParams]);

  function updateDay(dayId, changes) {
    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => day.id === dayId ? { ...day, ...changes } : day),
    }));
  }

  function addExercise(dayId, exercise) {
    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => day.id === dayId ? appendExercise(day, exercise) : day),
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
    if (!localFields.length) {
      setError("");
      setNotice("Your plan is up to date.");
      return savedPlan;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const body = { version: savedPlan.version };
      for (const field of localFields) {
        body[field] = field === "days" ? daysForSave(plan.days, savedPlan.days) : plan[field];
      }
      const csrfToken = await getCsrfToken();
      const result = await apiRequest(`/plans/${planId}`, {
        method: "PATCH",
        body,
        csrfToken,
      });
      setPlan(result);
      setSavedPlan(result);
      setConflict(null);
      setNotice("Plan saved successfully.");
      return result;
    } catch (requestError) {
      if (requestError.code === "VERSION_CONFLICT") {
        setConflict({ latest: null });
        await loadLatestPlan();
      } else {
        setError(requestError.message || "We could not save this plan.");
      }
    } finally {
      setSaving(false);
    }
    return null;
  }

  async function loadLatestPlan() {
    setSaving(true);
    setError("");
    try {
      const latest = await apiRequest(`/plans/${planId}`);
      setConflict({ latest });
    } catch {
      setError("We could not load the latest plan. Your draft is still here. Try again to compare versions.");
    } finally {
      setSaving(false);
    }
  }

  function resolveConflict(keepDraft) {
    const next = { ...latestPlan };
    if (keepDraft) {
      for (const field of localFields) next[field] = plan[field];
    }
    setPlan(next);
    setSavedPlan(latestPlan);
    setConflict(null);
    setError("");
    setNotice(keepDraft ? "Your draft is ready to review. Save the plan to keep your edits." : "Latest server plan loaded.");
  }

  async function startDay(dayId) {
    if (editorLocked) return;
    const dayIndex = plan.days.findIndex((day) => day.id === dayId);
    const snapshot = localFields.length ? await savePlan() : savedPlan;
    const day = snapshot?.days[dayIndex];
    if (!day?.exercises.length) return;
    setSaving(true);
    setError("");
    setActiveWorkout(false);
    try {
      const result = await startWorkout(planId, day.id);
      navigate(`/workout/${result.id}`);
    } catch (requestError) {
      setActiveWorkout(requestError.code === "ACTIVE_SESSION_EXISTS");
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
            <h1>Edit workout plan</h1>
            {error ? <p className="account-error" role="alert">{error}</p> : null}
            {activeWorkout ? <Link className="button button-secondary" to="/workout/active">Resume active workout</Link> : null}
            {notice ? <p className="account-status" role="status">{notice}</p> : null}
            {conflict ? (
              <section className="plan-version-conflict" aria-labelledby="plan-conflict-heading">
                <h2 id="plan-conflict-heading" ref={conflictHeading} tabIndex={-1}>Review changes from another tab</h2>
                {latestPlan ? (
                  <>
                    <p role="status">Your draft is based on version {savedPlan.version}. The latest saved version is {latestPlan.version}. Compare them before choosing what to keep.</p>
                    {overlappingFields.length ? (
                      <p>Both versions changed the {overlappingFields.map((field) => PLAN_FIELDS[field]).join(", ")}. Keeping your draft and saving it will replace the newer changes to those fields.</p>
                    ) : null}
                    <div className="plan-conflict-comparison">
                      <PlanConflictSummary label="Latest saved" plan={latestPlan} catalog={catalog} />
                      <PlanConflictSummary label="Your draft" plan={plan} catalog={catalog} />
                    </div>
                    <div className="plan-actions">
                      <button type="button" className="button button-secondary" onClick={() => resolveConflict(false)}>Discard my draft and load latest</button>
                      <button type="button" className="button button-primary" onClick={() => resolveConflict(true)}>Keep my draft for review</button>
                    </div>
                  </>
                ) : (
                  <button type="button" className="button button-secondary" disabled={saving} onClick={loadLatestPlan}>
                    {saving ? "Loading latest plan…" : "Retry loading latest plan"}
                  </button>
                )}
              </section>
            ) : null}
            <div className="plan-detail-heading">
              <label htmlFor="plan-detail-name">
                Plan name
                <input
                  disabled={editorLocked}
                  id="plan-detail-name"
                  maxLength="80"
                  onChange={(event) => setPlan({ ...plan, name: event.target.value })}
                  value={plan.name}
                />
              </label>
              <div className="plan-actions">
                <button className="button button-secondary" disabled={editorLocked} onClick={archivePlan} type="button">
                  Archive
                </button>
                <button className="button button-primary" disabled={editorLocked} onClick={savePlan} type="button">
                  {saving ? "Saving…" : "Save plan"}
                </button>
              </div>
            </div>
            <label className="plan-description-field" htmlFor="plan-detail-description">
              Description
              <textarea
                disabled={editorLocked}
                id="plan-detail-description"
                maxLength="500"
                onChange={(event) => setPlan({ ...plan, description: event.target.value })}
                value={plan.description}
              />
            </label>
            <fieldset aria-label="Workout days" className="plan-days" disabled={editorLocked}>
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
                      id={`exercise-picker-toggle-${day.id}`}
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
                      {localFields.length ? "Save and start training" : "Start workout"}
                    </button>
                  </div>
                  {pickerDayId === day.id ? (
                    <section
                      aria-label={`Choose exercises for ${day.label}`}
                      className="plan-exercise-picker"
                      id={`exercise-picker-${day.id}`}
                      onKeyDown={(event) => {
                        if (event.key !== "Escape") return;
                        event.preventDefault();
                        setPickerDayId(null);
                        document.getElementById(`exercise-picker-toggle-${day.id}`)?.focus();
                      }}
                    >
                      <div className="plan-picker-filters">
                        <label>
                          Search exercises
                          <input
                            autoComplete="off"
                            onChange={(event) => setExerciseQuery(event.target.value)}
                            placeholder="e.g. chest press, squat, dumbbell"
                            ref={pickerSearch}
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
                        {" "}Up to {MAX_DAY_EXERCISES} exercises per workout day.
                      </p>
                      <div className="plan-picker-results">
                        {matches.map((exercise) => {
                          const alreadyAdded = hasExercise(day, exercise.id);
                          return (
                            <div className="plan-picker-result" key={exercise.id}>
                              <div className="plan-picker-exercise">
                                <ExerciseArt exercise={exercise} variant="thumbnail" />
                                <div className="plan-picker-label">
                                  <strong>{exercise.name}</strong>
                                  <span>
                                    {exercise.primaryMuscleGroup.replaceAll("_", " ")} ·{" "}
                                    {exercise.equipment.map((item) => item.replaceAll("_", " ")).join(", ")}
                                  </span>
                                </div>
                              </div>
                              <button
                                className="button button-secondary"
                                disabled={alreadyAdded || day.exercises.length >= MAX_DAY_EXERCISES}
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
                          <article className="plan-exercise-row" key={entry.id ?? entry.exerciseId}>
                            <div>
                              <strong>{exercise?.name ?? "Catalog exercise"}</strong>
                              <span>{exercise?.trackingType.replaceAll("_", " ") ?? "Loading tracking type"}</span>
                              <div className="plan-reorder-controls" aria-label={`Reorder ${exercise?.name ?? "exercise"}`} role="group">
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
                                  step="any"
                                  onChange={(event) => setPlan((current) => ({
                                    ...current,
                                    days: current.days.map((item) => item.id === day.id
                                      ? {
                                          ...item,
                                          exercises: item.exercises.map((candidate) => candidate.position === entry.position
                                            ? { ...candidate, targetWeightKg: event.target.value === "" ? null : event.target.valueAsNumber }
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
            </fieldset>
          </>
        ) : <p className="account-error" role="alert">{error || "The requested plan is unavailable."}</p>}
      </section>
    </main>
  );
}
