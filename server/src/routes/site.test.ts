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

import { createSiteService } from "../services/site.js";

import { brandingSchema, navigationSchema } from "../validators/site.js";

const ORIGIN = "http://localhost:5174";

// TEST CONTENT

const branding = brandingSchema.parse({
  siteName: "MONOLITH",
  tagline: "Space. Form. Silence.",
});

const navigation = navigationSchema.parse({
  links: [
    {
      label: "Home",
      href: "/",
    },
    {
      label: "Projects",
      href: "/projects",
    },
    {
      label: "Studio",
      href: "/studio",
    },
    {
      label: "Contact",
      href: "/contact",
    },
  ],
});

// TEST FIXTURE

type Fixture = {
  connection: ReturnType<typeof createDatabase>;
  site: ReturnType<typeof createSiteService>;
  mediaId: string;
  headers: Record<string, string>;
};

async function withFixture(
  callback: (fixture: Fixture) => Promise<void> | void,
) {
  const connection = createDatabase(":memory:");

  try {
    migrate(connection.db, {
      migrationsFolder: env.migrationsPath,
    });

    const now = new Date();

    const mediaId = randomUUID();
    const administratorId = randomUUID();

    connection.db
      .insert(media)
      .values({
        id: mediaId,
        src: "/media/test-image.webp",
        filename: "test-image.webp",
        alt: "Test website image",
        mimeType: "image/webp",
        sizeBytes: 1000,
        width: 1600,
        height: 900,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    connection.db
      .insert(administrators)
      .values({
        id: administratorId,
        email: "site-test@monolith.test",
        name: "Site Test Administrator",
        passwordHash: "unused-test-hash",
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    const session = createSession(connection, administratorId);

    await callback({
      connection,

      site: createSiteService(connection),

      mediaId,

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

// TEST 01

test("Uninitialized content returns null", async () => {
  await withFixture(({ site }) => {
    assert.equal(site.getSection("homepage"), null);
  });
});

// TEST 02

test("Website content can be created and retrieved", async () => {
  await withFixture(({ site }) => {
    site.updateSection("branding", branding);

    const document = site.getSection("branding");

    assert.ok(document);

    assert.deepStrictEqual(document.content, branding);
  });
});

// TEST 03

test("Updating content replaces the existing document", async () => {
  await withFixture(({ site }) => {
    site.updateSection("branding", branding);

    const updatedBranding = {
      ...branding,
      tagline: "Architecture without compromise.",
    };

    site.updateSection("branding", updatedBranding);

    const document = site.getSection("branding");

    assert.ok(document);

    assert.deepStrictEqual(document.content, updatedBranding);

    const populatedSections = site
      .listSections()
      .filter((item) => item.document !== null);

    assert.equal(populatedSections.length, 1);
  });
});

// TEST 04

test("Invalid content does not replace saved content", async () => {
  await withFixture(({ site }) => {
    site.updateSection("branding", branding);

    assert.throws(() => {
      site.updateSection("branding", {
        siteName: "",
        tagline: "Invalid",
      });
    });

    const document = site.getSection("branding");

    assert.ok(document);

    assert.deepStrictEqual(document.content, branding);
  });
});

// TEST 05

test("Unsafe navigation URLs are rejected", () => {
  assert.throws(() => {
    navigationSchema.parse({
      links: [
        {
          label: "Unsafe",
          href: "javascript:alert(1)",
        },
      ],
    });
  });
});

// TEST 06

test("Website media references are resolved", async () => {
  await withFixture(({ site, mediaId }) => {
    site.updateSection("branding", {
      ...branding,
      logoMediaId: mediaId,
    });

    const document = site.getSection("branding");

    assert.ok(document);

    assert.deepStrictEqual(document.assets, {
      [mediaId]: {
        id: mediaId,
        src: "/media/test-image.webp",
        alt: "Test website image",
        width: 1600,
        height: 900,
      },
    });
  });
});

// TEST 07

test("Invalid website media references are rejected", async () => {
  await withFixture(({ site }) => {
    assert.throws(() => {
      site.updateSection("branding", {
        ...branding,
        logoMediaId: "nonexistent-image",
      });
    });

    assert.equal(site.getSection("branding"), null);
  });
});

// TEST 08

test("Media usage can be detected across documents", async () => {
  await withFixture(({ site, mediaId }) => {
    site.updateSection("branding", {
      ...branding,
      logoMediaId: mediaId,
      faviconMediaId: mediaId,
    });

    assert.deepStrictEqual(site.findMediaUsage(mediaId), ["branding"]);
  });
});

// TEST 09

test("Public content excludes internal timestamps", async () => {
  await withFixture(({ site }) => {
    site.updateSection("navigation", navigation);

    const document = site.getPublicSection("navigation");

    assert.deepStrictEqual(document, {
      content: navigation,
      assets: {},
    });
  });
});

// TEST 10

test("All seven website sections are registered", async () => {
  await withFixture(({ site }) => {
    const sections = site.listSections();

    assert.equal(sections.length, 7);

    assert.deepStrictEqual(
      sections.map((item) => item.section),
      [
        "homepage",
        "studio",
        "contact",
        "branding",
        "navigation",
        "footer",
        "seo",
      ],
    );
  });
});

// TEST 11

test("Website content endpoints enforce authentication and CSRF", async () => {
  await withFixture(async ({ connection, headers }) => {
    const app = createApp(connection);

    const server = app.listen(0, "127.0.0.1");

    try {
      await once(server, "listening");

      const address = server.address() as AddressInfo;

      const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;

      // Unauthenticated requests

      const unauthorized = await fetch(`${baseUrl}/admin/site`);

      assert.equal(unauthorized.status, 401);

      // Invalid CSRF token

      const invalidCsrf = await fetch(`${baseUrl}/admin/site/branding`, {
        method: "PUT",

        headers: {
          ...headers,
          "X-CSRF-Token": "invalid",
        },

        body: JSON.stringify(branding),
      });

      assert.equal(invalidCsrf.status, 403);

      // Valid authenticated update

      const updated = await fetch(`${baseUrl}/admin/site/branding`, {
        method: "PUT",
        headers,
        body: JSON.stringify(branding),
      });

      assert.equal(updated.status, 200);

      // Public content retrieval

      const publicResponse = await fetch(`${baseUrl}/public/site/branding`);

      assert.equal(publicResponse.status, 200);

      const body: unknown = await publicResponse.json();

      assert.deepStrictEqual(body, {
        data: {
          content: branding,
          assets: {},
        },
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
