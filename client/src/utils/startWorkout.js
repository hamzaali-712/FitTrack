import { apiRequest, getCsrfToken } from "../auth/api.js";
import { randomUUID } from "./randomUUID.js";

export async function startWorkout(planId, dayId) {
  const csrfToken = await getCsrfToken();
  return apiRequest("/sessions", {
    method: "POST",
    body: { planId, dayId },
    csrfToken,
    idempotencyKey: randomUUID(),
  });
}
