import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../auth/api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { startWorkout } from "../utils/startWorkout.js";

export default function TodayTraining() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const startLock = useRef(false);
  const [plans, setPlans] = useState(null);
  const [selection, setSelection] = useState("");
  const [dayId, setDayId] = useState("");
  const [plan, setPlan] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);
  const [activeWorkout, setActiveWorkout] = useState(false);
  const [retry, setRetry] = useState(0);
  const planId = selection || plans?.[0]?.id || "";
  const days = plan?.id === planId ? plan.days.filter((day) => day.exercises.length > 0) : null;
  const weekday = new Date().getDay();
  const day = days?.find((item) => item.id === dayId)
    ?? days?.find((item) => item.weekday === weekday)
    ?? days?.find((item) => item.weekday === null)
    ?? days?.[0];

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    apiRequest("/plans?sort=updated_desc&limit=50", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setPlans(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message || "Could not load plans.");
      });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (!planId) return;
    const controller = new AbortController();
    setLoadError("");
    apiRequest(`/plans/${planId}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setPlan(result);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message || "Could not load this plan.");
      });
    return () => controller.abort();
  }, [planId, retry]);

  async function begin() {
    if (!day || startLock.current) return;
    startLock.current = true;
    setStarting(true);
    setStartError("");
    setActiveWorkout(false);
    try {
      const session = await startWorkout(plan, day.id, user.id);
      navigate(`/workout/${session.id}`);
    } catch (error) {
      setActiveWorkout(error.code === "ACTIVE_SESSION_EXISTS");
      setStartError(error.message || "Could not start this workout.");
      if (error.code === "VERSION_CONFLICT") {
        setPlan(null);
        setRetry((value) => value + 1);
      }
    } finally {
      startLock.current = false;
      setStarting(false);
    }
  }

  return (
    <section aria-labelledby="today-training-title" className="analytics-panel today-training">
      <h2 id="today-training-title">Today’s training</h2>
      {loadError ? (
        <div role="alert">
          <p>{loadError}</p>
          <button className="button button-secondary" onClick={() => setRetry((value) => value + 1)} type="button">Retry loading plans</button>
        </div>
      ) : !plans ? (
        <p role="status">Loading workout plans…</p>
      ) : plans.length ? (
        <>
          <div className="today-training-fields">
            <div>
              <label htmlFor="today-training-plan">Plan</label>
              <select disabled={starting} id="today-training-plan" onChange={(event) => {
                setSelection(event.target.value);
                setDayId("");
                setStartError("");
                setActiveWorkout(false);
              }} value={planId}>
                {plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="today-training-day">Workout day</label>
              <select disabled={starting || !day} id="today-training-day" onChange={(event) => {
                setDayId(event.target.value);
                setStartError("");
                setActiveWorkout(false);
              }} value={day?.id ?? ""}>
                {!day ? <option value="">{days ? "No exercises yet" : "Loading days…"}</option> : null}
                {days?.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
            <button className="button button-primary" disabled={!day || starting} onClick={begin} type="button">
              {starting ? "Starting…" : "Start today’s goal"}
            </button>
          </div>
          {day ? <p className="today-training-summary">{day.exercises.length} {day.exercises.length === 1 ? "exercise" : "exercises"} in this workout</p> : null}
          {days && !days.length ? <p><Link className="text-link" to={`/plans/${planId}`}>Add exercises to this plan</Link></p> : null}
          {startError ? <p className="account-error" role="alert">{startError}</p> : null}
          {activeWorkout ? <Link className="text-link" to="/workout/active">Resume active workout</Link> : null}
        </>
      ) : (
        <p><Link className="text-link" to="/plans">Create a workout plan to get started</Link></p>
      )}
    </section>
  );
}
