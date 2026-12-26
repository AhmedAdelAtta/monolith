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

export function createApp(connection: DatabaseConnection) {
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

  app.use(
    express.json({
      limit: "1mb",
    }),
  );

  app.use(cookieParser());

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

  app.use("/api/v1/auth", createAuthRouter(connection));

  app.use("/api/v1/public", createPublicContentRouter(connection));

  app.use("/api/v1/admin", createAdminContentRouter(connection));

  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "The requested endpoint does not exist.",
      },
    });
  });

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
