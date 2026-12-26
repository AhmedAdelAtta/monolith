import assert from "node:assert/strict";
import test from "node:test";

import { randomUUID } from "node:crypto";
import { once } from "node:events";

import type { AddressInfo } from "node:net";

import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { createApp } from "../app.js";
import { env } from "../config/env.js";

import { createDatabase } from "../database/client.js";

import { administrators, media } from "../database/schema.js";

import { createSession, SESSION_COOKIE } from "../auth/session.js";

import { createContentService } from "../services/content.js";

import { projectSchema } from "../validators/content.js";

const ORIGIN = "http://localhost:5174";

async function withFixture(
  callback: (fixture: {
    connection: ReturnType<typeof createDatabase>;
    content: ReturnType<typeof createContentService>;
    categoryId: string;
    coverId: string;
    galleryId: string;
    headers: Record<string, string>;
  }) => Promise<void> | void,
) {
  const connection = createDatabase(":memory:");

  try {
    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    const content = createContentService(connection);

    const category = content.createCategory({
      name: "Cultural",
      slug: "cultural",
      position: 0,
    });

    const coverId = randomUUID();
    const galleryId = randomUUID();
    const administratorId = randomUUID();
    const now = new Date();

    connection.db
      .insert(media)
      .values([
        {
          id: coverId,
          src: "/media/test-cover.webp",
          filename: "test-cover.webp",
          alt: "Test project cover",
          mimeType: "image/webp",
          sizeBytes: 1000,
          width: 1600,
          height: 900,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: galleryId,
          src: "/media/test-gallery.webp",
          filename: "test-gallery.webp",
          alt: "Test gallery image",
          mimeType: "image/webp",
          sizeBytes: 1000,
          width: 1600,
          height: 900,
          createdAt: now,
          updatedAt: now,
        },
      ])
      .run();

    connection.db
      .insert(administrators)
      .values({
        id: administratorId,
        email: "content-test@monolith.test",
        name: "Content Test Administrator",
        passwordHash: "unused-test-password-hash",
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    const session = createSession(connection, administratorId);

    await callback({
      connection,
      content,
      categoryId: category.id,
      coverId,
      galleryId,

      headers: {
        Cookie: `${SESSION_COOKIE}=${session.token}`,
        Origin: ORIGIN,
        "X-CSRF-Token": session.csrfToken,
        "Content-Type": "application/json",
      },
    });
  } finally {
    connection.close();
  }
}

function projectInput(
  categoryId: string,
  coverId: string | null = null,
  publicationStatus: "draft" | "published" = "draft",
  galleryMediaIds: string[] = [],
) {
  return projectSchema.parse({
    number: "01",
    slug: "test-project",
    title: "Test Project",
    subtitle: "Architecture test",
    categoryId,
    year: 2026,
    location: "Test Location",
    area: "100 m²",
    status: "Concept",
    description: "Test project description.",
    concept: "Test architectural concept.",
    coverMediaId: coverId,
    galleryMediaIds,
    featured: true,
    publicationStatus,
    position: 0,
  });
}

test("Categories can be created and updated", async () => {
  await withFixture(({ content, categoryId }) => {
    const category = content.updateCategory(categoryId, {
      name: "Architecture",
      slug: "architecture",
      position: 1,
    });

    assert.equal(category.name, "Architecture");
    assert.equal(category.slug, "architecture");
  });
});

test("Duplicate category slugs are rejected", async () => {
  await withFixture(({ content }) => {
    assert.throws(() => {
      content.createCategory({
        name: "Duplicate",
        slug: "cultural",
        position: 1,
      });
    });
  });
});

test("Draft projects are not publicly visible", async () => {
  await withFixture(({ content, categoryId }) => {
    content.createProject(projectInput(categoryId));

    assert.equal(content.listProjects().length, 1);

    assert.equal(content.listPublishedProjects().length, 0);
  });
});

test("Published projects are publicly visible", async () => {
  await withFixture(({ content, categoryId, coverId }) => {
    content.createProject(projectInput(categoryId, coverId, "published"));

    const project = content.getPublishedProject("test-project");

    assert.equal(project.title, "Test Project");
    assert.equal(project.category, "Cultural");

    assert.deepEqual(project.cover, {
      src: "/media/test-cover.webp",
      alt: "Test project cover",
    });
  });
});

test("Published projects require cover images", async () => {
  await withFixture(({ categoryId }) => {
    assert.throws(() => {
      projectInput(categoryId, null, "published");
    });
  });
});

test("Invalid media references are rejected", async () => {
  await withFixture(({ content, categoryId }) => {
    assert.throws(() => {
      content.createProject(
        projectInput(categoryId, "nonexistent-media", "published"),
      );
    });

    assert.equal(content.listProjects().length, 0);
  });
});

test("Project galleries preserve image ordering", async () => {
  await withFixture(({ content, categoryId, coverId, galleryId }) => {
    const project = content.createProject(
      projectInput(categoryId, coverId, "published", [galleryId, coverId]),
    );

    assert.deepEqual(project.galleryMediaIds, [galleryId, coverId]);

    const updated = content.updateProject(
      project.id,
      projectInput(categoryId, coverId, "published", [coverId, galleryId]),
    );

    assert.deepEqual(updated.galleryMediaIds, [coverId, galleryId]);
  });
});

test("Categories in use cannot be deleted", async () => {
  await withFixture(({ content, categoryId }) => {
    content.createProject(projectInput(categoryId));

    assert.throws(() => {
      content.deleteCategory(categoryId);
    });
  });
});

test("Unpublishing removes public visibility", async () => {
  await withFixture(({ content, categoryId, coverId }) => {
    const project = content.createProject(
      projectInput(categoryId, coverId, "published"),
    );

    content.updateProject(
      project.id,
      projectInput(categoryId, coverId, "draft"),
    );

    assert.equal(content.listPublishedProjects().length, 0);

    assert.equal(content.listProjects().length, 1);
  });
});

test("Deleting a project preserves media assets", async () => {
  await withFixture(({ content, categoryId, coverId, galleryId }) => {
    const project = content.createProject(
      projectInput(categoryId, coverId, "published", [galleryId]),
    );

    content.deleteProject(project.id);

    assert.equal(content.listProjects().length, 0);

    assert.equal(content.listMedia().length, 2);
  });
});

test("Project ordering can be updated", async () => {
  await withFixture(({ content, categoryId }) => {
    const first = content.createProject(projectInput(categoryId));

    const second = content.createProject({
      ...projectInput(categoryId),
      slug: "second-project",
      title: "Second Project",
      position: 1,
    });

    const ordered = content.reorderProjects({
      items: [
        {
          id: first.id,
          position: 1,
        },
        {
          id: second.id,
          position: 0,
        },
      ],
    });

    assert.equal(ordered[0]?.id, second.id);
    assert.equal(ordered[1]?.id, first.id);
  });
});

test("Admin content endpoints enforce authentication and CSRF", async () => {
  await withFixture(async ({ connection, categoryId, headers }) => {
    const app = createApp(connection);

    const server = app.listen(0, "127.0.0.1");

    try {
      await once(server, "listening");

      const address = server.address() as AddressInfo;

      const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;

      const unauthorized = await fetch(`${baseUrl}/admin/projects`);

      assert.equal(unauthorized.status, 401);

      const authenticated = await fetch(`${baseUrl}/admin/projects`, {
        headers,
      });

      assert.equal(authenticated.status, 200);

      const invalidCsrf = await fetch(`${baseUrl}/admin/projects`, {
        method: "POST",
        headers: {
          ...headers,
          "X-CSRF-Token": "invalid",
        },
        body: JSON.stringify(projectInput(categoryId)),
      });

      assert.equal(invalidCsrf.status, 403);

      const created = await fetch(`${baseUrl}/admin/projects`, {
        method: "POST",
        headers,
        body: JSON.stringify(projectInput(categoryId)),
      });

      assert.equal(created.status, 201);

      const publicResponse = await fetch(`${baseUrl}/public/projects`);

      assert.equal(publicResponse.status, 200);

      const body: unknown = await publicResponse.json();

      assert.deepStrictEqual(body, {
        data: [],
      });
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }
  });
});
