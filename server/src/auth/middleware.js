import { ApiError } from "../errors/ApiError.js";
import { findCurrentSession, requireCsrfOrigin, validateCsrfToken } from "./session.js";
import { User } from "../models/User.js";

export function createAuthMiddleware(config) {
  async function requireSession(req, _res, next) {
    const session = await findCurrentSession(req, config);
    if (!session?.userId) {
      throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
    }
    req.authSession = session;
    req.authUserId = session.userId;
    const user = await User.findById(session.userId);
    if (!user || !["user", "admin"].includes(user.role)) {
      throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
    }
    req.authUser = user;
    _res.setHeader("Cache-Control", "private, no-store");
    next();
  }

  async function requireCsrf(req, _res, next) {
    requireCsrfOrigin(req, config.allowedOrigins);
    const session = req.authSession ?? (await findCurrentSession(req, config));
    const token = req.get("x-csrf-token");
    if (!session || !validateCsrfToken(session, token)) {
      throw new ApiError(403, "CSRF_REJECTED", "The CSRF token is missing or invalid.");
    }
    req.authSession = session;
    next();
  }

  function requireRoles(...roles) {
    return (req, _res, next) => {
      if (!req.authUser || !roles.includes(req.authUser.role)) {
        throw new ApiError(403, "FORBIDDEN", "You do not have access to this portal.");
      }
      next();
    };
  }

  return { requireCsrf, requireSession, requireRoles };
}
