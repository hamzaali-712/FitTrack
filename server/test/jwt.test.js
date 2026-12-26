import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import jwt from "jsonwebtoken";
import { signAccessToken, verifyAccessToken } from "../src/auth/jwt.js";

const config = { authHmacSecret: "test-secret-only-for-jwt-correctness" };
const subject = "0123456789abcdef01234567";
const key = createHmac("sha256", config.authHmacSecret).update("fittrack-jwt-signing-v1").digest();
const options = { algorithm: "HS256", issuer: "fittrack-api", audience: "fittrack-web",
  subject, jwtid: "test-id", expiresIn: 1800 };

test("JWT verification enforces signature, algorithm, issuer, audience, expiry and claims", () => {
  assert.equal(verifyAccessToken(signAccessToken(subject, config), config).sub, subject);
  for (const overrides of [
    { issuer: "another-api" }, { audience: "another-app" }, { algorithm: "HS384" },
    { expiresIn: -1 }, { subject: "invalid-id" },
  ]) {
    const token = jwt.sign({}, key, { ...options, ...overrides });
    assert.throws(() => verifyAccessToken(token, config));
  }
  assert.throws(() => verifyAccessToken(jwt.sign({}, "untrusted-secret", options), config));
  assert.throws(() => verifyAccessToken(jwt.sign({}, null, { ...options, algorithm: "none" }), config));
  const { jwtid, ...withoutId } = options;
  assert.throws(() => verifyAccessToken(jwt.sign({}, key, withoutId), config));
  const { expiresIn, ...withoutExpiry } = options;
  assert.throws(() => verifyAccessToken(jwt.sign({}, key, withoutExpiry), config));
  assert.throws(() => verifyAccessToken("malformed.token.value", config));
});
