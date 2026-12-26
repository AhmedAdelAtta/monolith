import { Router } from "express";

import type { ErrorRequestHandler } from "express";

import multer from "multer";

import { rateLimit } from "express-rate-limit";

import { z } from "zod";

import type { DatabaseConnection } from "../database/client.js";

import {
  requireAuth,
  requireCsrf,
  requireTrustedOrigin,
} from "../middleware/auth.js";

import { ContentError } from "../services/content.js";

import { createMediaService } from "../services/media.service.js";

import {
  MAX_UPLOAD_BYTES,
  mediaUploadSchema,
  mediaReplacementSchema,
  mediaUpdateSchema,
} from "../validators/media.validator.js";

function parseMediaId(value: unknown): string {
  return z.string().trim().min(1).max(100).parse(value);
}

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 2,
    parts: 4,
    fieldSize: 4096,
  },
});

const mediaErrorHandler: ErrorRequestHandler = (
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

  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";

    response.status(tooLarge ? 413 : 400).json({
      error: {
        code: error.code,

        message: tooLarge
          ? "Images cannot exceed 20 MB."
          : "Invalid image upload.",
      },
    });

    return;
  }

  if (error instanceof z.ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid media information.",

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

export function createMediaRouter(
  connection: DatabaseConnection,
  storagePath?: string,
) {
  const router = Router();

  const service = createMediaService(connection, storagePath);

  const uploadLimiter = rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
      error: {
        code: "UPLOAD_RATE_LIMIT",
        message: "Too many uploads. Try again shortly.",
      },
    },
  });

  router.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");

    next();
  });

  router.use(requireAuth(connection));

  // LIST MEDIA

  router.get("/", (_request, response) => {
    response.json({
      data: service.listMedia(),
    });
  });

  // GET MEDIA DETAILS

  router.get("/:id", (request, response) => {
    response.json({
      data: service.requireMedia(parseMediaId(request.params.id)),
    });
  });

  // GET MEDIA USAGE

  router.get("/:id/usage", (request, response) => {
    response.json({
      data: service.getMediaUsage(parseMediaId(request.params.id)),
    });
  });

  // UPLOAD MEDIA

  router.post(
    "/",
    requireTrustedOrigin,
    requireCsrf,
    uploadLimiter,
    upload.single("file"),

    async (request, response, next) => {
      try {
        if (!request.file) {
          throw new ContentError(
            400,
            "FILE_REQUIRED",
            "Select an image to upload.",
          );
        }

        const input = mediaUploadSchema.parse(request.body ?? {});

        const image = await service.uploadMedia(
          request.file.buffer,
          request.file.originalname,
          input.alt,
        );

        response.status(201).json({
          data: image,
        });
      } catch (error) {
        next(error);
      }
    },
  );

  // UPDATE ALT TEXT

  router.patch(
    "/:id",
    requireTrustedOrigin,
    requireCsrf,

    (request, response) => {
      const input = mediaUpdateSchema.parse(request.body);

      response.json({
        data: service.updateMedia(parseMediaId(request.params.id), input.alt),
      });
    },
  );

  // REPLACE IMAGE FILE

  router.put(
    "/:id/replace",
    requireTrustedOrigin,
    requireCsrf,
    uploadLimiter,
    upload.single("file"),

    async (request, response, next) => {
      try {
        if (!request.file) {
          throw new ContentError(
            400,
            "FILE_REQUIRED",
            "Select a replacement image.",
          );
        }

        const input = mediaReplacementSchema.parse(request.body ?? {});

        const image = await service.replaceMedia(
          parseMediaId(request.params.id),
          request.file.buffer,
          request.file.originalname,
          input.alt,
        );

        response.json({
          data: image,
        });
      } catch (error) {
        next(error);
      }
    },
  );

  // DELETE MEDIA

  router.delete(
    "/:id",
    requireTrustedOrigin,
    requireCsrf,

    (request, response) => {
      service.deleteMedia(parseMediaId(request.params.id));

      response.status(204).end();
    },
  );

  router.use(mediaErrorHandler);

  return router;
}
