import assert from "node:assert/strict";
import test from "node:test";

import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { env } from "../config/env.js";
import { createDatabase } from "./client.js";
import { siteSettings } from "./schema.js";

test("SQLite database connection is available", () => {
  const connection = createDatabase(":memory:");

  try {
    const result = connection.sqlite.prepare("SELECT 1 AS value").get();

    assert.deepStrictEqual(result, {
      value: 1,
    });
  } finally {
    connection.close();
  }
});

test("Foreign-key enforcement is enabled", () => {
  const connection = createDatabase(":memory:");

  try {
    const result = connection.sqlite.pragma("foreign_keys", { simple: true });

    assert.strictEqual(result, 1);
  } finally {
    connection.close();
  }
});

test("Database migrations create the settings table", () => {
  const connection = createDatabase(":memory:");

  try {
    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    const table = connection.sqlite
      .prepare(
        `SELECT name
         FROM sqlite_master
         WHERE type = 'table'
         AND name = 'site_settings'`,
      )
      .get();

    assert.deepStrictEqual(table, {
      name: "site_settings",
    });
  } finally {
    connection.close();
  }
});

test("Settings can be created and retrieved", () => {
  const connection = createDatabase(":memory:");

  try {
    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    connection.db
      .insert(siteSettings)
      .values({
        key: "site.name",
        value: "MONOLITH",
        updatedAt: new Date(),
      })
      .run();

    const setting = connection.db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, "site.name"))
      .get();

    assert.ok(setting);
    assert.strictEqual(setting.key, "site.name");
    assert.strictEqual(setting.value, "MONOLITH");
    assert.ok(setting.updatedAt instanceof Date);
  } finally {
    connection.close();
  }
});

test("Repeated migrations preserve existing content", () => {
  const connection = createDatabase(":memory:");

  try {
    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    connection.db
      .insert(siteSettings)
      .values({
        key: "site.name",
        value: "Updated MONOLITH",
        updatedAt: new Date(),
      })
      .run();

    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    const settings = connection.db.select().from(siteSettings).all();

    assert.strictEqual(settings.length, 1);

    const setting = settings[0];

    assert.ok(setting);
    assert.strictEqual(setting.key, "site.name");
    assert.strictEqual(setting.value, "Updated MONOLITH");
  } finally {
    connection.close();
  }
});
