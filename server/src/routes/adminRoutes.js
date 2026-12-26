import { Router } from "express";
import { createAuthMiddleware } from "../auth/middleware.js";
import { User } from "../models/User.js";
import { Exercise } from "../models/Exercise.js";
import { WorkoutPlan } from "../models/WorkoutPlan.js";
import { WorkoutSession } from "../models/WorkoutSession.js";

export function createAdminRouter(config) {
  const router = Router();
  const { requireSession, requireRoles } = createAuthMiddleware(config);
  router.use(requireSession, requireRoles("admin"));
  router.get("/overview", async (_req, res) => {
    const [users, exercises, plans, sessions] = await Promise.all(
      [User, Exercise, WorkoutPlan, WorkoutSession].map((model) => model.countDocuments({})),
    );
    res.json({ data: { users, exercises, plans, sessions } });
  });
  return router;
}
