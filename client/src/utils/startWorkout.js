import { apiRequest, getCsrfToken } from "../auth/api.js";
import { randomUUID } from "./randomUUID.js";
import { readTargetPreference } from "./workoutTime.js";

export async function startWorkout(plan, dayId, userId) {
  const { id: planId, version: planVersion } = plan;
  const csrfToken = await getCsrfToken();
  try {
    return await apiRequest("/sessions", {
      method: "POST",
      body: { planId, dayId, planVersion, targetMinutes: readTargetPreference(userId) },
      csrfToken,
      idempotencyKey: randomUUID(),
    });
  } catch (error) {
    if (error.code === "ACTIVE_SESSION_EXISTS" || !error.status || error.status >= 500) {
      const active = await apiRequest("/sessions/active").catch(() => null);
      if (active?.sourcePlanId === planId && active.sourceDayId === dayId &&
          active.sourcePlanVersion === planVersion) return active;
    }
    throw error;
  }
}
