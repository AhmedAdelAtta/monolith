import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";

import { createApp } from "./app.js";
import { createDatabase } from "./database/client.js";

async function withTestServer(callback: (baseUrl: string) => Promise<void>) {
  const connection = createDatabase(":memory:");

  const app = createApp(connection);

  const server = app.listen(0, "127.0.0.1");

  try {
    await once(server, "listening");

    const address = server.address() as AddressInfo;

    const baseUrl = `http://127.0.0.1:${address.port}`;

    await callback(baseUrl);
  } finally {
    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    } finally {
      connection.close();
    }
  }
}

test("Health endpoint returns a healthy API response", async () => {
  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`);

    assert.equal(response.status, 200);

    const body: unknown = await response.json();

    assert.deepEqual(body, {
      status: "ok",
      service: "monolith-api",
      version: "1.0.0",
      database: "connected",
    });
  });
});

test("Unknown API endpoints return JSON 404 responses", async () => {
  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/unknown`);

    assert.equal(response.status, 404);

    const body: unknown = await response.json();

    assert.deepEqual(body, {
      error: {
        code: "NOT_FOUND",
        message: "The requested endpoint does not exist.",
      },
    });
  });
});

test("API responses include security headers", async () => {
  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`);

    assert.equal(response.headers.get("x-content-type-options"), "nosniff");

    assert.equal(response.headers.get("x-powered-by"), null);
  });
});

test("Unapproved origins do not receive CORS permission", async () => {
  await withTestServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`, {
      headers: {
        Origin: "https://untrusted.example",
      },
    });

    assert.equal(response.headers.get("access-control-allow-origin"), null);
  });
});
