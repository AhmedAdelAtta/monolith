import { Router } from "express";

import type { ErrorRequestHandler, RequestHandler } from "express";

import { z } from "zod";

import type { DatabaseConnection } from "../database/client.js";

import {
  requireAuth,
  requireCsrf,
  requireTrustedOrigin,
} from "../middleware/auth.js";

import { ContentError, createContentService } from "../services/content.js";

import {
  categorySchema,
  projectSchema,
  reorderSchema,
} from "../validators/content.js";

const requireMutationSecurity: RequestHandler = (request, response, next) => {
  if (
    request.method === "GET" ||
    request.method === "HEAD" ||
    request.method === "OPTIONS"
  ) {
    next();
    return;
  }

  requireTrustedOrigin(request, response, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }

    requireCsrf(request, response, next);
  });
};

const contentErrorHandler: ErrorRequestHandler = (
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
        message: "Invalid content data.",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });

    return;
  }

  if (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("SQLITE_CONSTRAINT")
  ) {
    response.status(409).json({
      error: {
        code: "CONTENT_CONFLICT",
        message: "The content conflicts with an existing record or reference.",
      },
    });

    return;
  }

  next(error);
};

// PUBLIC CONTENT ROUTES

export function createPublicContentRouter(connection: DatabaseConnection) {
  const router = Router();

  const content = createContentService(connection);

  router.get("/categories", (_request, response) => {
    response.json({
      data: content.listPublicCategories(),
    });
  });

  router.get("/projects", (request, response) => {
    const featuredOnly = request.query.featured === "true";

    response.json({
      data: content.listPublishedProjects(featuredOnly),
    });
  });

  router.get("/projects/:slug", (request, response) => {
    response.json({
      data: content.getPublishedProject(request.params.slug),
    });
  });

  router.use(contentErrorHandler);

  return router;
}

// PROTECTED ADMINISTRATION ROUTES

export function createAdminContentRouter(connection: DatabaseConnection) {
  const router = Router();

  const content = createContentService(connection);

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");

    next();
  });

  router.use(requireAuth(connection));
  router.use(requireMutationSecurity);

  // CATEGORIES

  router.get("/categories", (_request, response) => {
    response.json({
      data: content.listCategories(),
    });
  });

  router.post("/categories", (request, response) => {
    const input = categorySchema.parse(request.body);

    response.status(201).json({
      data: content.createCategory(input),
    });
  });

  router.put("/categories/reorder", (request, response) => {
    const input = reorderSchema.parse(request.body);

    response.json({
      data: content.reorderCategories(input),
    });
  });

  router.put("/categories/:id", (request, response) => {
    const input = categorySchema.parse(request.body);

    response.json({
      data: content.updateCategory(request.params.id, input),
    });
  });

  router.delete("/categories/:id", (request, response) => {
    content.deleteCategory(request.params.id);

    response.status(204).end();
  });

  // MEDIA LIBRARY

  router.get("/media", (_request, response) => {
    response.json({
      data: content.listMedia(),
    });
  });

  // PROJECTS

  router.get("/projects", (_request, response) => {
    response.json({
      data: content.listProjects(),
    });
  });

  router.post("/projects", (request, response) => {
    const input = projectSchema.parse(request.body);

    response.status(201).json({
      data: content.createProject(input),
    });
  });

  router.put("/projects/reorder", (request, response) => {
    const input = reorderSchema.parse(request.body);

    response.json({
      data: content.reorderProjects(input),
    });
  });

  router.get("/projects/:id", (request, response) => {
    response.json({
      data: content.getProjectDetails(request.params.id),
    });
  });

  router.put("/projects/:id", (request, response) => {
    const input = projectSchema.parse(request.body);

    response.json({
      data: content.updateProject(request.params.id, input),
    });
  });

  router.delete("/projects/:id", (request, response) => {
    content.deleteProject(request.params.id);

    response.status(204).end();
  });

  router.use(contentErrorHandler);

  return router;
}
