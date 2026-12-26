import { createHmac, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

export const ACCESS_TTL_SECONDS = 30 * 60;
const issuer = "fittrack-api";
const audience = "fittrack-web";

function signingKey(config) {
  // Separate JWT key material from the existing CSRF and rate-limit HMAC uses.
  return createHmac("sha256", config.authHmacSecret).update("fittrack-jwt-signing-v1").digest();
}

export function signAccessToken(userId, config) {
  return jwt.sign({}, signingKey(config), {
    algorithm: "HS256", issuer, audience,
    subject: userId.toString(), jwtid: randomUUID(), expiresIn: ACCESS_TTL_SECONDS,
  });
}

export function verifyAccessToken(token, config) {
  const claims = jwt.verify(token, signingKey(config), {
    algorithms: ["HS256"], issuer, audience, maxAge: ACCESS_TTL_SECONDS,
  });
  if (!/^[a-f\d]{24}$/i.test(claims.sub) || typeof claims.jti !== "string" ||
      !Number.isInteger(claims.exp) || !Number.isInteger(claims.iat)) {
    throw new Error("Invalid access token claims.");
  }
  return claims;
}
