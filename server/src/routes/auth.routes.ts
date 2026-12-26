import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { env } from "../config/env.js";

import type { DatabaseConnection } from "../database/client.js";

import { administrators } from "../database/schema.js";

import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  hashPassword,
  verifyPassword,
} from "../auth/password.js";

import {
  cookieOptions,
  createCsrfToken,
  createSession,
  revokeSession,
  SESSION_COOKIE,
  SESSION_DURATION,
} from "../auth/session.js";

import type { AuthenticatedSession } from "../auth/session.js";

import {
  readSessionToken,
  requireAuth,
  requireCsrf,
  requireTrustedOrigin,
} from "../middleware/auth.js";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),

  password: z.string().min(1).max(128),
});

const dummyHash = hashPassword("monolith-invalid-account-password");

export function createAuthRouter(connection: DatabaseConnection) {
  const router = Router();

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");

    next();
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    message: {
      error: {
        code: "TOO_MANY_ATTEMPTS",
        message: "Too many login attempts. Try again later.",
      },
    },
  });

  router.post(
    "/login",
    requireTrustedOrigin,
    loginLimiter,

    async (request, response, next) => {
      try {
        const result = loginSchema.safeParse(request.body);

        if (!result.success) {
          response.status(400).json({
            error: {
              code: "INVALID_INPUT",
              message: "Enter a valid email and password.",
            },
          });

          return;
        }

        const { email, password } = result.data;

        const administrator = connection.db
          .select()
          .from(administrators)
          .where(eq(administrators.email, email))
          .get();

        const validPassword = await verifyPassword(
          password,
          administrator?.passwordHash ?? (await dummyHash),
        );

        const blockedDemo =
          env.isProduction &&
          (email === DEMO_EMAIL || password === DEMO_PASSWORD);

        if (
          !administrator ||
          !administrator.active ||
          !validPassword ||
          blockedDemo
        ) {
          response.status(401).json({
            error: {
              code: "INVALID_CREDENTIALS",
              message: "Invalid email or password.",
            },
          });

          return;
        }

        const previousToken = readSessionToken(request);

        if (previousToken) {
          revokeSession(connection, previousToken);
        }

        const session = createSession(connection, administrator.id);

        response.cookie(SESSION_COOKIE, session.token, {
          ...cookieOptions,
          maxAge: SESSION_DURATION,
        });

        response.status(200).json({
          administrator: {
            id: administrator.id,
            email: administrator.email,
            name: administrator.name,
          },

          csrfToken: session.csrfToken,
          expiresAt: session.expiresAt,
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/me",
    requireAuth(connection),

    (request, response) => {
      const session = response.locals.session as AuthenticatedSession;

      const token = readSessionToken(request);

      if (!token) {
        response.sendStatus(401);
        return;
      }

      response.json({
        administrator: session.administrator,
        csrfToken: createCsrfToken(token),
        expiresAt: session.expiresAt,
      });
    },
  );

  router.post(
    "/logout",
    requireTrustedOrigin,
    requireAuth(connection),
    requireCsrf,

    (request, response) => {
      const token = readSessionToken(request);

      if (token) {
        revokeSession(connection, token);
      }

      response.clearCookie(SESSION_COOKIE, cookieOptions);

      response.status(200).json({
        success: true,
      });
    },
  );

  return router;
}
