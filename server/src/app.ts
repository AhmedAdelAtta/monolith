import express from "express";

import type { ErrorRequestHandler } from "express";

import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";

import type { DatabaseConnection } from "./database/client.js";

import { createAuthRouter } from "./routes/auth.routes.js";

import {
  createPublicContentRouter,
  createAdminContentRouter,
} from "./routes/content.routes.js";

import {
  createPublicSiteRouter,
  createAdminSiteRouter,
} from "./routes/site.routes.js";

import { createMediaRouter } from "./routes/media.routes.js";

export function createApp(
  connection: DatabaseConnection,
  mediaPath = env.mediaPath,
) {
  const app = express();

  app.disable("x-powered-by");

  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(null, false);
      },

      credentials: true,

      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

      allowedHeaders: ["Content-Type", "X-CSRF-Token"],
    }),
  );

  // PUBLIC MEDIA FILES

  app.use(
    "/media",

    (_request, response, next) => {
      response.setHeader("Cross-Origin-Resource-Policy", "cross-origin");

      next();
    },

    express.static(mediaPath, {
      dotfiles: "deny",
      index: false,
      redirect: false,
      maxAge: "1y",
      immutable: true,
      fallthrough: true,
    }),
  );

  // REQUEST PARSING

  app.use(
    express.json({
      limit: "1mb",
    }),
  );

  app.use(cookieParser());

  // HEALTH CHECK

  app.get("/api/v1/health", (_request, response) => {
    response.setHeader("Cache-Control", "no-store");

    try {
      connection.sqlite.prepare("SELECT 1").get();

      response.status(200).json({
        status: "ok",
        service: "monolith-api",
        version: "1.0.0",
        database: "connected",
      });
    } catch {
      response.status(503).json({
        status: "unavailable",
        service: "monolith-api",
        database: "disconnected",
      });
    }
  });

  // AUTHENTICATION

  app.use("/api/v1/auth", createAuthRouter(connection));

  // WEBSITE CONTENT

  app.use("/api/v1/public/site", createPublicSiteRouter(connection));

  app.use("/api/v1/admin/site", createAdminSiteRouter(connection));

  // MEDIA MANAGEMENT

  app.use("/api/v1/admin/media", createMediaRouter(connection, mediaPath));

  // PROJECT AND CATEGORY CONTENT

  app.use("/api/v1/public", createPublicContentRouter(connection));

  app.use("/api/v1/admin", createAdminContentRouter(connection));

  // NOT FOUND

  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "The requested endpoint does not exist.",
      },
    });
  });

  // GLOBAL ERROR HANDLER

  const errorHandler: ErrorRequestHandler = (
    error,
    _request,
    response,
    next,
  ) => {
    if (response.headersSent) {
      next(error);
      return;
    }

    console.error("[MONOLITH API]", error);

    if (
      error instanceof SyntaxError &&
      "status" in error &&
      error.status === 400
    ) {
      response.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "The request contains invalid JSON.",
        },
      });

      return;
    }

    if (error instanceof Error && "status" in error && error.status === 413) {
      response.status(413).json({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "The request body is too large.",
        },
      });

      return;
    }

    response.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected server error occurred.",
      },
    });
  };

  app.use(errorHandler);

  return app;
}
