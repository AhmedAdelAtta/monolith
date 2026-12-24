import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import { env } from "../config/env.js";
import * as schema from "./schema.js";

export function createDatabase(databasePath = env.databasePath) {
  if (databasePath !== ":memory:") {
    mkdirSync(dirname(databasePath), {
      recursive: true,
    });
  }

  const sqlite = new Database(databasePath);

  try {
    sqlite.pragma("foreign_keys = ON");
    sqlite.pragma("busy_timeout = 5000");

    if (databasePath !== ":memory:") {
      sqlite.pragma("journal_mode = WAL");
    }

    const db = drizzle(sqlite, {
      schema,
    });

    return {
      sqlite,
      db,

      close() {
        sqlite.close();
      },
    };
  } catch (error) {
    sqlite.close();
    throw error;
  }
}

export type DatabaseConnection = ReturnType<typeof createDatabase>;
