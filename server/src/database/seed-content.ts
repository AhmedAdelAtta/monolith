import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { env } from "../config/env.js";
import { categorySchema, projectSchema } from "../validators/content.js";
import { siteSchemas, siteSectionSchema } from "../validators/site.js";
import { createDatabase } from "./client.js";
import { categories, projects, siteSettings } from "./schema.js";
import { seedStarterMedia } from "./seedStarterMedia.js";
import type { StarterAsset } from "./seedStarterMedia.js";

const seedKey = "seed:starter-content:v1";
const seedData = new URL("../../../src/data/", import.meta.url);

const starterProjectSchema = z
  .object(projectSchema.shape)
  .omit({
    categoryId: true,
    coverMediaId: true,
    galleryMediaIds: true,
    featured: true,
    publicationStatus: true,
    position: true,
  })
  .extend({
    category: z.string(),
    featured: z.boolean(),
  });

async function seedContent() {
  if (env.isProduction) return;

  const connection = createDatabase();
  const { db } = connection;

  try {
    const alreadySeeded = () =>
      db
        .select({ key: siteSettings.key })
        .from(siteSettings)
        .where(eq(siteSettings.key, seedKey))
        .get() !== undefined;

    if (alreadySeeded()) {
      console.log("[MONOLITH] Starter content already initialized.");
      return;
    }

    const [projectData, siteData] = await Promise.all([
      readFile(new URL("starter-projects.json", seedData), "utf8"),
      readFile(new URL("starter-site.json", seedData), "utf8"),
    ]);

    const starterProjects = z
      .array(starterProjectSchema)
      .parse(JSON.parse(projectData));
    const starterSite = z
      .record(z.string(), z.unknown())
      .parse(JSON.parse(siteData));
    const raw = siteSchemas.homepage.parse(starterSite.homepage);
    const { ids, imported } = await seedStarterMedia(connection);

    starterSite.homepage = {
      ...raw,
      hero: { ...raw.hero, imageMediaId: ids["the-void"] },
      philosophy: { ...raw.philosophy, imageMediaId: ids.philosophy },
      studioPreview: {
        ...raw.studioPreview,
        imageMediaId: ids["studio-model"],
      },
    };
    const studio = siteSchemas.studio.parse(starterSite.studio);
    starterSite.studio = {
      ...studio,
      heroMediaId: ids["studio-model"],
      story: { ...studio.story, imageMediaId: ids.philosophy },
    };

    db.transaction(
      (tx) => {
        if (alreadySeeded()) return;

        const now = new Date();

        for (const [position, data] of starterProjects.entries()) {
          const { category, ...fields } = data;
          const slug = category.toLowerCase();
          const categoryInput = categorySchema.parse({
            name: category,
            slug,
            position,
          });
          tx.insert(categories)
            .values({
              ...categoryInput,
              id: randomUUID(),
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoNothing({ target: categories.slug })
            .run();

          const categoryRow = tx
            .select({ id: categories.id })
            .from(categories)
            .where(eq(categories.slug, slug))
            .get();
          const coverMediaId = ids[data.slug as StarterAsset];
          if (!categoryRow || !coverMediaId) {
            throw new Error(
              `Missing category or starter cover for ${fields.slug}.`,
            );
          }

          projectSchema.parse({
            ...fields,
            categoryId: categoryRow.id,
            coverMediaId,
            position,
            publicationStatus: "published",
          });
          tx.insert(projects)
            .values({
              ...fields,
              categoryId: categoryRow.id,
              coverMediaId,
              position,
              publicationStatus: "published",
              id: randomUUID(),
              createdAt: now,
              updatedAt: now,
              publishedAt: now,
            })
            .onConflictDoNothing({ target: projects.slug })
            .run();
        }

        for (const section of siteSectionSchema.options) {
          const content = siteSchemas[section].parse(starterSite[section]);
          tx.insert(siteSettings)
            .values({
              key: `site.content.${section}`,
              value: JSON.stringify(content),
              updatedAt: now,
            })
            .onConflictDoNothing({ target: siteSettings.key })
            .run();
        }

        tx.insert(siteSettings)
          .values({ key: seedKey, value: "true", updatedAt: now })
          .run();
      },
      { behavior: "immediate" },
    );

    console.log(
      `[MONOLITH] Starter content initialized. ${imported} images imported.`,
    );
  } finally {
    connection.close();
  }
}

seedContent().catch((error: unknown) => {
  console.error("[MONOLITH] Starter content setup failed.", error);
  process.exitCode = 1;
});
