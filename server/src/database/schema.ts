import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// GLOBAL SETTINGS

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", {
    mode: "timestamp_ms",
  }).notNull(),
});

// AUTHENTICATION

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

// PROJECT CATEGORIES

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  position: integer("position").notNull().default(0),

  createdAt: integer("created_at", {
    mode: "timestamp_ms",
  }).notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp_ms",
  }).notNull(),
});

// MEDIA LIBRARY

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),

  src: text("src").notNull().unique(),

  thumbnailSrc: text("thumbnail_src"),

  filename: text("filename").notNull(),

  alt: text("alt").notNull().default(""),

  mimeType: text("mime_type").notNull(),

  sizeBytes: integer("size_bytes").notNull(),

  width: integer("width"),

  height: integer("height"),

  createdAt: integer("created_at", {
    mode: "timestamp_ms",
  }).notNull(),

  updatedAt: integer("updated_at", {
    mode: "timestamp_ms",
  }).notNull(),
});

// PROJECTS

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),

    number: text("number").notNull(),

    slug: text("slug").notNull().unique(),

    title: text("title").notNull(),

    subtitle: text("subtitle").notNull().default(""),

    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, {
        onDelete: "restrict",
      }),

    year: integer("year").notNull(),

    location: text("location").notNull().default(""),

    area: text("area").notNull().default(""),

    status: text("status").notNull().default("Concept"),

    description: text("description").notNull().default(""),

    concept: text("concept").notNull().default(""),

    coverMediaId: text("cover_media_id").references(() => media.id, {
      onDelete: "restrict",
    }),

    featured: integer("featured", {
      mode: "boolean",
    })
      .notNull()
      .default(false),

    publicationStatus: text("publication_status", {
      enum: ["draft", "published"],
    })
      .notNull()
      .default("draft"),

    position: integer("position").notNull().default(0),

    publishedAt: integer("published_at", {
      mode: "timestamp_ms",
    }),

    createdAt: integer("created_at", {
      mode: "timestamp_ms",
    }).notNull(),

    updatedAt: integer("updated_at", {
      mode: "timestamp_ms",
    }).notNull(),
  },
  (table) => [
    index("projects_category_idx").on(table.categoryId),
    index("projects_publication_idx").on(table.publicationStatus),
    index("projects_position_idx").on(table.position),
    index("projects_featured_idx").on(table.featured),
  ],
);

// ORDERED PROJECT GALLERIES

export const projectGallery = sqliteTable(
  "project_gallery",
  {
    id: text("id").primaryKey(),

    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, {
        onDelete: "cascade",
      }),

    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, {
        onDelete: "restrict",
      }),

    position: integer("position").notNull().default(0),
  },
  (table) => [
    index("gallery_project_idx").on(table.projectId),
    uniqueIndex("gallery_project_media_unique").on(
      table.projectId,
      table.mediaId,
    ),
  ],
);

// DATABASE TYPES

export type SiteSetting = typeof siteSettings.$inferSelect;

export type NewSiteSetting = typeof siteSettings.$inferInsert;

export type Administrator = typeof administrators.$inferSelect;

export type Session = typeof sessions.$inferSelect;

export type Category = typeof categories.$inferSelect;

export type Media = typeof media.$inferSelect;

export type Project = typeof projects.$inferSelect;

export type ProjectGalleryItem = typeof projectGallery.$inferSelect;
