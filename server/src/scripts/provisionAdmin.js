import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { loadEnvironment } from "../config/env.js";
import { connectDatabase } from "../db/connect.js";
import { validateRegistration } from "../auth/validation.js";
import { provisionAccounts } from "../auth/provisionAccounts.js";
import { verifyPassword } from "../auth/password.js";
import { User } from "../models/User.js";

// This operator command never runs at application startup or through a public route.
const credentialFile = new URL("../../../.env.admin.local", import.meta.url);
try {
  const config = loadEnvironment();
  let saved;
  try { saved = dotenv.parse(await readFile(credentialFile)); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const email = saved?.ADMIN_EMAIL ?? process.env.ADMIN_EMAIL ?? "admin@fittrack.example";
  const password = saved?.ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD ?? randomBytes(24).toString("base64url");
  const account = validateRegistration({ name: "FitTrack Administrator", email, password });
  if (password.length < 15 || password.includes("FitTrack-Admin-Demo")) throw new Error("Use a private password with at least 15 characters.");
  await connectDatabase(config.mongoUri);
  const existing = await User.findOne({ emailNormalized: account.emailNormalized }).select("+passwordHash");
  if (existing && (existing.role !== "admin" || !(await verifyPassword(existing.passwordHash, password)))) {
    throw new Error("The email is already registered. Existing permissions and passwords were preserved.");
  }
  if (!saved) {
    await writeFile(credentialFile, `ADMIN_EMAIL=${JSON.stringify(account.emailNormalized)}\nADMIN_PASSWORD=${JSON.stringify(password)}\n`, { flag: "wx", mode: 0o600 });
  }
  await provisionAccounts([{ ...account, role: "admin" }]);
  console.log("Admin account ready. Private credentials are in the git-ignored .env.admin.local file.");
} catch (error) {
  console.error("Admin provisioning failed:", ["VALIDATION_ERROR"].includes(error.code) ? "Check the admin email and password." : error.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[redacted MongoDB URI]"));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
