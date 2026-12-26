import { z } from "zod";

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export const MAX_IMAGE_PIXELS = 40_000_000;

export const IMAGE_MAX_DIMENSION = 2560;

export const THUMBNAIL_MAX_DIMENSION = 480;

export const IMAGE_QUALITY = 88;

export const THUMBNAIL_QUALITY = 78;

const altSchema = z.string().trim().max(500);

export const mediaUploadSchema = z
  .object({
    alt: altSchema.default(""),
  })
  .strict();

export const mediaReplacementSchema = z
  .object({
    alt: altSchema.optional(),
  })
  .strict();

export const mediaUpdateSchema = z
  .object({
    alt: altSchema,
  })
  .strict();

export type MediaUploadInput = z.infer<typeof mediaUploadSchema>;

export type MediaReplacementInput = z.infer<typeof mediaReplacementSchema>;

export type MediaUpdateInput = z.infer<typeof mediaUpdateSchema>;
