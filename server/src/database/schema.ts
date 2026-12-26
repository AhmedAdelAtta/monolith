import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp_ms",
  }).notNull(),
});

export const administrators = sqliteTable("administrators", {
  id: text("id").primaryKey(),

  email: text("email").notNull().unique(),

  name: text("name").notNull(),

  passwordHash: text("password_hash").notNull(),

  active: integer("active", {
    mode: "boolean",
  })
    .notNull()
    .default(true),

  createdAt: integer("created_at", {
    mode: "timestamp_ms",
  }).notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp_ms",
  }).notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),

    administratorId: text("administrator_id")
      .notNull()
      .references(() => administrators.id, {
        onDelete: "cascade",
      }),

    tokenHash: text("token_hash").notNull().unique(),

    createdAt: integer("created_at", {
      mode: "timestamp_ms",
    }).notNull(),

    expiresAt: integer("expires_at", {
      mode: "timestamp_ms",
    }).notNull(),
  },
  (table) => [
    index("sessions_administrator_idx").on(table.administratorId),

    index("sessions_expiration_idx").on(table.expiresAt),
  ],
);

export type SiteSetting = typeof siteSettings.$inferSelect;

export type NewSiteSetting = typeof siteSettings.$inferInsert;

export type Administrator = typeof administrators.$inferSelect;

export type Session = typeof sessions.$inferSelect;
