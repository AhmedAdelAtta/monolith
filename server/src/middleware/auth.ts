import type { Request, RequestHandler } from "express";

import { env } from "../config/env.js";

import type { DatabaseConnection } from "../database/client.js";

import {
  getSession,
  SESSION_COOKIE,
  verifyCsrfToken,
} from "../auth/session.js";

export function readSessionToken(request: Request): string | undefined {
  const token: unknown = request.cookies?.[SESSION_COOKIE];

  return typeof token === "string" ? token : undefined;
}

export const requireTrustedOrigin: RequestHandler = (
  request,
  response,
  next,
) => {
  const origin = request.get("origin");

  if (!origin || !env.corsOrigins.includes(origin)) {
    response.status(403).json({
      error: {
        code: "INVALID_ORIGIN",
        message: "Request origin is not allowed.",
      },
    });

    return;
  }

  next();
};

export function requireAuth(connection: DatabaseConnection): RequestHandler {
  return (request, response, next) => {
    const token = readSessionToken(request);

    const session = token ? getSession(connection, token) : undefined;

    if (!session) {
      response.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication is required.",
        },
      });

      return;
    }

    response.locals.session = session;

    next();
  };
}

export const requireCsrf: RequestHandler = (request, response, next) => {
  const token = readSessionToken(request);

  const csrfToken = request.get("X-CSRF-Token");

  if (!token || !csrfToken || !verifyCsrfToken(token, csrfToken)) {
    response.status(403).json({
      error: {
        code: "INVALID_CSRF_TOKEN",
        message: "Invalid security token.",
      },
    });

    return;
  }

  next();
};
