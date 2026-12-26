import { User } from "../models/User.js";
import { validateRegistration } from "./validation.js";
import { hashPassword } from "./password.js";

export const DEMO_ACCOUNTS = [
  { role: "admin", name: "Demo Admin", email: "admin@fittrack.example", password: "FitTrack-Admin-Demo-2026!" },
  { role: "user", name: "Demo User", email: "user@fittrack.example", password: "FitTrack-User-Demo-2026!" },
];

export function seedAccountsInput(config, env, demo = false) {
  if (demo && (config.nodeEnv === "production" ||
      !/^mongodb:\/\/(?:127\.0\.0\.1|localhost):\d+\//.test(config.mongoUri))) {
    throw new Error("Demo credentials are permitted only in non-production loopback MongoDB databases.");
  }
  const accounts = demo ? DEMO_ACCOUNTS : ["admin", "user"].map((role) => ({
    role, name: role === "admin" ? "FitTrack Admin" : "FitTrack User",
    email: env[`SEED_${role.toUpperCase()}_EMAIL`],
    password: env[`SEED_${role.toUpperCase()}_PASSWORD`],
  }));
  const validated = accounts.map(({ role, ...account }) => {
    const input = validateRegistration(account);
    if (!demo && (input.password.length < 15 ||
        DEMO_ACCOUNTS.some((item) => item.password === input.password))) {
      throw new Error("Provide unique private seed passwords of at least 15 characters.");
    }
    return { ...input, role };
  });
  if (validated[0].emailNormalized === validated[1].emailNormalized) {
    throw new Error("Admin and user emails must be distinct.");
  }
  return validated;
}

export async function provisionAccounts(accounts) {
  const results = [];
  for (const { password, ...account } of accounts) {
    // Never promote or reset an existing account, even when a seed email already exists.
    const result = await User.updateOne({ emailNormalized: account.emailNormalized }, {
      $setOnInsert: { ...account, passwordHash: await hashPassword(password) },
    }, { upsert: true, runValidators: true });
    results.push({ email: account.emailNormalized, created: result.upsertedCount === 1 });
  }
  return results;
}
