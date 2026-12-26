import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { and, eq, gt, lte } from "drizzle-orm";

import type { CookieOptions } from "express";

import { env } from "../config/env.js";

import type { DatabaseConnection } from "../database/client.js";

import { administrators, sessions } from "../database/schema.js";

import { DEMO_EMAIL } from "./password.js";

export const SESSION_COOKIE = "monolith_session";

export const SESSION_DURATION = 8 * 60 * 60 * 1000;

export const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "strict",
  path: "/",
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createCsrfToken(sessionToken: string): string {
  return createHash("sha256")
    .update(`monolith:csrf:${sessionToken}`)
    .digest("hex");
}

export function verifyCsrfToken(
  sessionToken: string,
  csrfToken: string,
): boolean {
  if (!/^[a-f0-9]{64}$/.test(csrfToken)) {
    return false;
  }

  const expected = Buffer.from(createCsrfToken(sessionToken), "hex");

  const actual = Buffer.from(csrfToken, "hex");

  return timingSafeEqual(expected, actual);
}

export function createSession(
  connection: DatabaseConnection,
  administratorId: string,
) {
  const token = randomBytes(32).toString("hex");

  const now = new Date();

  const expiresAt = new Date(now.getTime() + SESSION_DURATION);

  connection.db.delete(sessions).where(lte(sessions.expiresAt, now)).run();

  connection.db
    .insert(sessions)
    .values({
      id: randomUUID(),
      administratorId,
      tokenHash: hashToken(token),
      createdAt: now,
      expiresAt,
    })
    .run();

  return {
    token,
    expiresAt,
    csrfToken: createCsrfToken(token),
  };
}

export function getSession(connection: DatabaseConnection, token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return undefined;
  }

  const result = connection.db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,

      administrator: {
        id: administrators.id,
        email: administrators.email,
        name: administrators.name,
      },
    })
    .from(sessions)
    .innerJoin(administrators, eq(sessions.administratorId, administrators.id))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(administrators.active, true),
      ),
    )
    .get();

  if (env.isProduction && result?.administrator.email === DEMO_EMAIL) {
    return undefined;
  }

  return result;
}

export function revokeSession(
  connection: DatabaseConnection,
  token: string,
): void {
  connection.db
    .delete(sessions)
    .where(eq(sessions.tokenHash, hashToken(token)))
    .run();
}

export type AuthenticatedSession = NonNullable<ReturnType<typeof getSession>>;
