import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { createApp } from "../server/src/app.js";
import { seedExerciseCatalog } from "../server/src/catalog/exerciseSeed.js";
import { connectDatabase } from "../server/src/db/connect.js";
import { provisionAccounts, seedAccountsInput } from "../server/src/auth/provisionAccounts.js";

const port = Number(process.env.FITTRACK_E2E_PORT ?? 5189);
const dist = fileURLToPath(new URL("../client/dist/", import.meta.url));
const database = await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [{ launchTimeout: 60_000 }] });
try {
  await connectDatabase(database.getUri("fittrack_workout_e2e"));
  await seedExerciseCatalog();
  await provisionAccounts(seedAccountsInput({ nodeEnv: "test", mongoUri: database.getUri("fittrack_workout_e2e") }, {}, true));
} catch (error) {
  await mongoose.disconnect();
  await database.stop();
  throw error;
}

const api = createApp({ config: {
  allowedOrigins: [`http://127.0.0.1:${port}`],
  authHmacSecret: randomBytes(32).toString("hex"),
  nodeEnv: "test",
  trustProxyHops: 0,
} });

const app = express();
app.use((req, res, next) => req.path.startsWith("/api/v1/") ? api(req, res) : next());
app.use(express.static(dist));
app.get(/^\/(?!assets\/).*$/, (_req, res) => {
  // The test fixture uses local assets and system fallback fonts.
  res.setHeader("Content-Security-Policy", "style-src 'self' 'unsafe-inline'; font-src 'self'");
  res.sendFile("index.html", { root: dist });
});
const server = app.listen(port, "127.0.0.1");

async function stop() {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await database.stop();
}

process.once("SIGTERM", stop);
process.once("SIGINT", stop);
