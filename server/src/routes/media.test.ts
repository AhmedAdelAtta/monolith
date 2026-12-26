import assert from "node:assert/strict";
import test from "node:test";

import { existsSync, mkdtempSync, rmSync } from "node:fs";

import { tmpdir } from "node:os";

import { basename, join } from "node:path";

import { randomUUID } from "node:crypto";
import { once } from "node:events";

import type { AddressInfo } from "node:net";

import sharp from "sharp";

import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { createApp } from "../app.js";
import { env } from "../config/env.js";

import { createDatabase } from "../database/client.js";

import { administrators } from "../database/schema.js";

import { createSession, SESSION_COOKIE } from "../auth/session.js";

import { createMediaService } from "../services/media.service.js";

import { createContentService } from "../services/content.js";

import { createSiteService } from "../services/site.js";

import { projectSchema } from "../validators/content.js";

import { ContentError } from "../services/content.js";

const ORIGIN = "http://localhost:5174";

// TEST IMAGE GENERATOR

async function createTestImage(width = 1200, height = 800) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: "#999991",
    },
  })
    .png()
    .toBuffer();
}

// ISOLATED TEST FIXTURE

type Fixture = {
  connection: ReturnType<typeof createDatabase>;

  service: ReturnType<typeof createMediaService>;

  storagePath: string;

  headers: Record<string, string>;
};

async function withFixture(
  callback: (fixture: Fixture) => Promise<void> | void,
) {
  const storagePath = mkdtempSync(join(tmpdir(), "monolith-media-"));

  const connection = createDatabase(":memory:");

  try {
    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    const administratorId = randomUUID();

    const now = new Date();

    connection.db
      .insert(administrators)
      .values({
        id: administratorId,

        email: "media-test@monolith.test",

        name: "Media Test Administrator",

        passwordHash: "unused-test-hash",

        active: true,

        createdAt: now,

        updatedAt: now,
      })
      .run();

    const session = createSession(connection, administratorId);

    await callback({
      connection,

      storagePath,

      service: createMediaService(connection, storagePath),

      headers: {
        Cookie: `${SESSION_COOKIE}=${session.token}`,

        Origin: ORIGIN,

        "X-CSRF-Token": session.csrfToken,
      },
    });
  } finally {
    connection.close();

    rmSync(storagePath, {
      recursive: true,
      force: true,
    });
  }
}

// TEST 01

test("Uploaded images are converted to WebP", async () => {
  await withFixture(async ({ service, storagePath }) => {
    const image = await service.uploadMedia(
      await createTestImage(),
      "architecture.png",
      "Architectural image",
    );

    assert.equal(image.mimeType, "image/webp");

    assert.equal(image.width, 1200);
    assert.equal(image.height, 800);

    assert.equal(image.alt, "Architectural image");

    const path = join(storagePath, basename(image.src));

    assert.equal(existsSync(path), true);

    const metadata = await sharp(path).metadata();

    assert.equal(metadata.format, "webp");
  });
});

// TEST 02

test("Large images are resized proportionally", async () => {
  await withFixture(async ({ service }) => {
    const image = await service.uploadMedia(
      await createTestImage(3200, 1600),
      "large-image.png",
    );

    assert.equal(image.width, 2560);
    assert.equal(image.height, 1280);
  });
});

// TEST 03

test("Media thumbnails are generated", async () => {
  await withFixture(async ({ service, storagePath }) => {
    const image = await service.uploadMedia(
      await createTestImage(),
      "thumbnail-test.png",
    );

    assert.ok(image.thumbnailSrc);

    const path = join(storagePath, basename(image.thumbnailSrc));

    assert.equal(existsSync(path), true);

    const metadata = await sharp(path).metadata();

    assert.equal(metadata.width, 480);
    assert.equal(metadata.height, 320);
  });
});

// TEST 04

test("Invalid image data is rejected", async () => {
  await withFixture(async ({ service }) => {
    await assert.rejects(
      () => service.uploadMedia(Buffer.from("not an image"), "fake.png"),

      (error: unknown) =>
        error instanceof ContentError && error.code === "INVALID_IMAGE",
    );

    assert.equal(service.listMedia().length, 0);
  });
});

// TEST 05

test("Media alt text can be updated", async () => {
  await withFixture(async ({ service }) => {
    const image = await service.uploadMedia(
      await createTestImage(),
      "alt-test.png",
      "Original alt text",
    );

    const updated = service.updateMedia(image.id, "Updated alt text");

    assert.equal(updated.alt, "Updated alt text");

    assert.equal(updated.src, image.src);
  });
});

// TEST 06

test("Image replacement preserves the media identifier", async () => {
  await withFixture(async ({ service, storagePath }) => {
    const original = await service.uploadMedia(
      await createTestImage(),
      "original.png",
      "Original alt",
    );

    const replacement = await service.replaceMedia(
      original.id,
      await createTestImage(800, 600),
      "replacement.png",
    );

    assert.equal(replacement.id, original.id);

    assert.notEqual(replacement.src, original.src);

    assert.equal(replacement.alt, "Original alt");

    assert.equal(replacement.width, 800);

    assert.equal(existsSync(join(storagePath, basename(original.src))), false);

    assert.equal(service.listMedia().length, 1);
  });
});

// TEST 07

test("Unused media can be deleted", async () => {
  await withFixture(async ({ service, storagePath }) => {
    const image = await service.uploadMedia(
      await createTestImage(),
      "delete-test.png",
    );

    assert.ok(image.thumbnailSrc);

    service.deleteMedia(image.id);

    assert.equal(service.getMedia(image.id), undefined);

    assert.equal(existsSync(join(storagePath, basename(image.src))), false);

    assert.equal(
      existsSync(join(storagePath, basename(image.thumbnailSrc))),
      false,
    );
  });
});

// TEST 08

test("Project cover and gallery references prevent deletion", async () => {
  await withFixture(async ({ service, connection }) => {
    const image = await service.uploadMedia(
      await createTestImage(),
      "project-image.png",
    );

    const content = createContentService(connection);

    const category = content.createCategory({
      name: "Cultural",
      slug: "cultural",
      position: 0,
    });

    const project = content.createProject(
      projectSchema.parse({
        number: "01",
        slug: "media-test-project",
        title: "Media Test Project",
        categoryId: category.id,
        year: 2026,
        coverMediaId: image.id,
        galleryMediaIds: [image.id],
      }),
    );

    const usage = service.getMediaUsage(image.id);

    assert.equal(usage.inUse, true);

    assert.equal(usage.coverProjects[0]?.id, project.id);

    assert.equal(usage.galleryProjects[0]?.id, project.id);

    assert.throws(
      () => service.deleteMedia(image.id),

      (error: unknown) =>
        error instanceof ContentError && error.code === "MEDIA_IN_USE",
    );
  });
});

// TEST 09

test("Website content references prevent media deletion", async () => {
  await withFixture(async ({ service, connection }) => {
    const image = await service.uploadMedia(
      await createTestImage(),
      "branding-image.png",
    );

    const site = createSiteService(connection);

    site.updateSection("branding", {
      siteName: "MONOLITH",
      tagline: "Space. Form. Silence.",
      logoMediaId: image.id,
    });

    const usage = service.getMediaUsage(image.id);

    assert.deepEqual(usage.websiteSections, ["branding"]);

    assert.throws(
      () => service.deleteMedia(image.id),

      (error: unknown) =>
        error instanceof ContentError && error.code === "MEDIA_IN_USE",
    );
  });
});

// TEST 10

test("Media API enforces security and serves uploaded images", async () => {
  await withFixture(async ({ connection, service, storagePath, headers }) => {
    const app = createApp(connection, storagePath);

    const server = app.listen(0, "127.0.0.1");

    try {
      await once(server, "listening");

      const address = server.address() as AddressInfo;

      const baseUrl = `http://127.0.0.1:${address.port}`;

      const endpoint = `${baseUrl}/api/v1/admin/media`;

      const unauthorized = await fetch(endpoint);

      assert.equal(unauthorized.status, 401);

      const imageBuffer = await createTestImage();

      function createForm() {
        const form = new FormData();

        form.append(
          "file",

          new Blob([new Uint8Array(imageBuffer)], { type: "image/png" }),

          "api-test.png",
        );

        form.append("alt", "API test image");

        return form;
      }

      const invalidCsrf = await fetch(endpoint, {
        method: "POST",

        headers: {
          ...headers,
          "X-CSRF-Token": "invalid",
        },

        body: createForm(),
      });

      assert.equal(invalidCsrf.status, 403);

      const uploaded = await fetch(endpoint, {
        method: "POST",
        headers,
        body: createForm(),
      });

      assert.equal(uploaded.status, 201);

      const image = service.listMedia()[0];

      assert.ok(image);

      assert.equal(image.alt, "API test image");

      const publicImage = await fetch(`${baseUrl}${image.src}`);

      assert.equal(publicImage.status, 200);

      assert.equal(publicImage.headers.get("content-type"), "image/webp");

      const publicBuffer = Buffer.from(await publicImage.arrayBuffer());

      assert.ok(publicBuffer.length > 0);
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
