import mongoose from "mongoose";
import { loadEnvironment } from "../config/env.js";
import { connectDatabase } from "../db/connect.js";
import { seedAccountsInput, provisionAccounts } from "../auth/provisionAccounts.js";

try {
  const config = loadEnvironment();
  const accounts = seedAccountsInput(config, process.env, process.argv.includes("--demo"));
  await connectDatabase(config.mongoUri);
  const results = await provisionAccounts(accounts);
  for (const result of results) console.log(`${result.email}: ${result.created ? "created" : "already exists; unchanged"}`);
} catch (error) {
  console.error("Account provisioning failed:", error.code === "VALIDATION_ERROR" ? "Set valid SEED_ADMIN_EMAIL/PASSWORD and SEED_USER_EMAIL/PASSWORD." : "Check configuration, database access, and seed credential requirements in README.md.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
