import { Router } from "express";
import type { ErrorRequestHandler } from "express";
import { z } from "zod";

import type { DatabaseConnection } from "../database/client.js";

import {
  requireAuth,
  requireCsrf,
  requireTrustedOrigin,
} from "../middleware/auth.js";

import { ContentError } from "../services/content.js";
import { createSiteService } from "../services/site.js";
import { siteSectionSchema } from "../validators/site.js";

const siteErrorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ContentError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });

    return;
  }

  if (error instanceof z.ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid website content.",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });

    return;
  }

  next(error);
};

// PUBLIC WEBSITE CONTENT

export function createPublicSiteRouter(connection: DatabaseConnection) {
  const router = Router();
  const site = createSiteService(connection);

  router.get("/", (_request, response) => {
    response.json({
      data: site.getPublicSite(),
    });
  });

  router.get("/:section", (request, response) => {
    const section = siteSectionSchema.parse(request.params.section);

    response.json({
      data: site.getPublicSection(section),
    });
  });

  router.use(siteErrorHandler);

  return router;
}

// PROTECTED ADMIN WEBSITE CONTENT

export function createAdminSiteRouter(connection: DatabaseConnection) {
  const router = Router();
  const site = createSiteService(connection);

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");

    next();
  });

  router.use(requireAuth(connection));

  // LIST ALL CONTENT DOCUMENTS

  router.get("/", (_request, response) => {
    response.json({
      data: site.listSections(),
    });
  });

  // GET INDIVIDUAL CONTENT DOCUMENT

  router.get("/:section", (request, response) => {
    const section = siteSectionSchema.parse(request.params.section);

    response.json({
      data: site.getSection(section),
    });
  });

  // UPDATE CONTENT DOCUMENT

  router.put(
    "/:section",
    requireTrustedOrigin,
    requireCsrf,
    (request, response) => {
      const section = siteSectionSchema.parse(request.params.section);

      const document = site.updateSection(section, request.body);

      response.json({
        data: document,
      });
    },
  );

  router.use(siteErrorHandler);

  return router;
}
