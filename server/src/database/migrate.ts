import { mkdirSync } from "node:fs";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { env } from "../config/env.js";
import { createDatabase } from "./client.js";

mkdirSync(env.mediaPath, {
  recursive: true,
});

const connection = createDatabase();

try {
  console.log("[MONOLITH] Applying database migrations...");

  migrate(connection.db, {
    migrationsFolder: env.migrationsPath,
  });

  console.log("[MONOLITH] Database is ready.");
  console.log(`[MONOLITH] Database: ${env.databasePath}`);
  console.log(`[MONOLITH] Media: ${env.mediaPath}`);
} catch (error) {
  console.error("[MONOLITH] Database migration failed.", error);

  process.exitCode = 1;
} finally {
  connection.close();
}
