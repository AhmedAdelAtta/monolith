import assert from "node:assert/strict";
import test from "node:test";

import { randomUUID } from "node:crypto";
import { once } from "node:events";

import type { AddressInfo } from "node:net";

import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import { createApp } from "../app.js";
import { env } from "../config/env.js";

import { createDatabase } from "../database/client.js";

import { administrators } from "../database/schema.js";

import { hashPassword, verifyPassword } from "./password.js";

import {
  createCsrfToken,
  createSession,
  getSession,
  revokeSession,
  verifyCsrfToken,
} from "./session.js";

const EMAIL = "test@monolith.test";
const PASSWORD = "TestPassword123!";

const ORIGIN = "http://localhost:5174";

async function withDatabase(
  callback: (
    connection: ReturnType<typeof createDatabase>,
    administratorId: string,
  ) => Promise<void> | void,
) {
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
        email: EMAIL,
        name: "Test Administrator",
        passwordHash: await hashPassword(PASSWORD),
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    await callback(connection, administratorId);
  } finally {
    connection.close();
  }
}

async function withApi(callback: (baseUrl: string) => Promise<void>) {
  await withDatabase(async (connection) => {
    const app = createApp(connection);

    const server = app.listen(0, "127.0.0.1");

    try {
      await once(server, "listening");

      const address = server.address() as AddressInfo;

      await callback(`http://127.0.0.1:${address.port}/api/v1/auth`);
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
}

async function login(baseUrl: string, password = PASSWORD, origin = ORIGIN) {
  return fetch(`${baseUrl}/login`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },

    body: JSON.stringify({
      email: EMAIL,
      password,
    }),
  });
}

test("Passwords are hashed with unique salts", async () => {
  const first = await hashPassword(PASSWORD);
  const second = await hashPassword(PASSWORD);

  assert.notEqual(first, PASSWORD);
  assert.notEqual(first, second);
});

test("Correct passwords are accepted", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.equal(await verifyPassword(PASSWORD, hash), true);
});

test("Incorrect passwords are rejected", async () => {
  const hash = await hashPassword(PASSWORD);

  assert.equal(await verifyPassword("incorrect", hash), false);
});

test("Malformed password hashes are rejected", async () => {
  assert.equal(await verifyPassword(PASSWORD, "invalid-hash"), false);
});

test("Sessions can be created and retrieved", async () => {
  await withDatabase((connection, administratorId) => {
    const session = createSession(connection, administratorId);

    const stored = getSession(connection, session.token);

    assert.ok(stored);

    assert.equal(stored.administrator.id, administratorId);
  });
});

test("Revoked sessions are rejected", async () => {
  await withDatabase((connection, administratorId) => {
    const session = createSession(connection, administratorId);

    revokeSession(connection, session.token);

    assert.equal(getSession(connection, session.token), undefined);
  });
});

test("CSRF tokens are bound to sessions", () => {
  const token = "a".repeat(64);
  const otherToken = "b".repeat(64);

  const csrf = createCsrfToken(token);

  assert.equal(verifyCsrfToken(token, csrf), true);

  assert.equal(verifyCsrfToken(otherToken, csrf), false);
});

test("Unauthenticated requests are rejected", async () => {
  await withApi(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/me`);

    assert.equal(response.status, 401);
  });
});

test("Invalid login credentials are rejected", async () => {
  await withApi(async (baseUrl) => {
    const response = await login(baseUrl, "incorrect");

    assert.equal(response.status, 401);
  });
});

test("Untrusted login origins are rejected", async () => {
  await withApi(async (baseUrl) => {
    const response = await login(
      baseUrl,
      PASSWORD,
      "https://untrusted.example",
    );

    assert.equal(response.status, 403);
  });
});

test("Login creates an HTTP-only session cookie", async () => {
  await withApi(async (baseUrl) => {
    const response = await login(baseUrl);

    assert.equal(response.status, 200);

    const cookie = response.headers.get("set-cookie");

    assert.ok(cookie);

    assert.match(cookie, /monolith_session=/);

    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
  });
});

test("Authenticated sessions can be restored", async () => {
  await withApi(async (baseUrl) => {
    const response = await login(baseUrl);

    assert.equal(response.status, 200);

    const cookie = response.headers.get("set-cookie")?.split(";")[0];

    assert.ok(cookie);

    const sessionResponse = await fetch(`${baseUrl}/me`, {
      headers: {
        Cookie: cookie,
      },
    });

    assert.equal(sessionResponse.status, 200);
  });
});

test("Logout requires CSRF protection", async () => {
  await withApi(async (baseUrl) => {
    const response = await login(baseUrl);

    assert.equal(response.status, 200);

    const cookie = response.headers.get("set-cookie")?.split(";")[0];

    assert.ok(cookie);

    const logoutResponse = await fetch(`${baseUrl}/logout`, {
      method: "POST",

      headers: {
        Cookie: cookie,
        Origin: ORIGIN,
      },
    });

    assert.equal(logoutResponse.status, 403);
  });
});

test("Logout revokes the authenticated session", async () => {
  await withApi(async (baseUrl) => {
    const response = await login(baseUrl);

    assert.equal(response.status, 200);

    const cookie = response.headers.get("set-cookie")?.split(";")[0];

    assert.ok(cookie);

    const body: unknown = await response.json();

    assert.ok(
      body &&
        typeof body === "object" &&
        "csrfToken" in body &&
        typeof body.csrfToken === "string",
    );

    const logoutResponse = await fetch(`${baseUrl}/logout`, {
      method: "POST",

      headers: {
        Cookie: cookie,
        Origin: ORIGIN,
        "X-CSRF-Token": body.csrfToken,
      },
    });

    assert.equal(logoutResponse.status, 200);

    const sessionResponse = await fetch(`${baseUrl}/me`, {
      headers: {
        Cookie: cookie,
      },
    });

    assert.equal(sessionResponse.status, 401);
  });
});
