import { randomUUID } from "node:crypto";

import { mkdirSync, unlinkSync } from "node:fs";

import { writeFile } from "node:fs/promises";

import { basename, join } from "node:path";

import { desc, eq } from "drizzle-orm";

import sharp from "sharp";
import type { OutputInfo } from "sharp";

import { env } from "../config/env.js";

import type { DatabaseConnection } from "../database/client.js";

import { media, projects, projectGallery } from "../database/schema.js";

import type { Media } from "../database/schema.js";

import {
  MAX_UPLOAD_BYTES,
  MAX_IMAGE_PIXELS,
  IMAGE_MAX_DIMENSION,
  THUMBNAIL_MAX_DIMENSION,
  IMAGE_QUALITY,
  THUMBNAIL_QUALITY,
} from "../validators/media.validator.js";

import { ContentError } from "./content.js";

import { createSiteService } from "./site.js";

const MEDIA_PREFIX = "/media/";

type ProcessedImage = {
  src: string;
  thumbnailSrc: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
};

export function createMediaService(
  connection: DatabaseConnection,
  storagePath = env.mediaPath,
) {
  const { db } = connection;

  const site = createSiteService(connection);

  mkdirSync(storagePath, {
    recursive: true,
  });

  // SAFE FILE CLEANUP

  function removeManagedFile(src: string | null): void {
    if (!src || !src.startsWith(MEDIA_PREFIX)) {
      return;
    }

    const filename = src.slice(MEDIA_PREFIX.length);

    if (!/^[a-f0-9-]{36}(?:-thumb)?\.webp$/.test(filename)) {
      return;
    }

    try {
      unlinkSync(join(storagePath, filename));
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return;
      }

      console.error("[MONOLITH] Media cleanup failed:", filename, error);
    }
  }

  function removeImageFiles(image: {
    src: string;
    thumbnailSrc: string | null;
  }): void {
    removeManagedFile(image.src);

    removeManagedFile(image.thumbnailSrc);
  }

  // IMAGE PROCESSING

  async function processImage(
    buffer: Buffer,
    originalFilename: string,
  ): Promise<ProcessedImage> {
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      throw new ContentError(
        400,
        "INVALID_IMAGE_SIZE",
        "The image must be between 1 byte and 20 MB.",
      );
    }

    let fullImage: {
      data: Buffer;
      info: OutputInfo;
    };

    let thumbnail: Buffer;

    try {
      const source = sharp(buffer, {
        limitInputPixels: MAX_IMAGE_PIXELS,
        failOn: "error",
      });

      const metadata = await source.metadata();

      const format = metadata.format;

      const supportedFormat =
        format === "jpeg" ||
        format === "png" ||
        format === "webp" ||
        (format === "heif" && metadata.compression === "av1");

      if (
        !supportedFormat ||
        !metadata.width ||
        !metadata.height ||
        (metadata.pages ?? 1) > 1
      ) {
        throw new Error("Unsupported image format.");
      }

      fullImage = await source
        .clone()
        .rotate()
        .resize({
          width: IMAGE_MAX_DIMENSION,
          height: IMAGE_MAX_DIMENSION,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({
          quality: IMAGE_QUALITY,
          effort: 4,
        })
        .toBuffer({
          resolveWithObject: true,
        });

      thumbnail = await sharp(fullImage.data)
        .resize({
          width: THUMBNAIL_MAX_DIMENSION,
          height: THUMBNAIL_MAX_DIMENSION,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({
          quality: THUMBNAIL_QUALITY,
        })
        .toBuffer();
    } catch {
      throw new ContentError(
        400,
        "INVALID_IMAGE",
        "Upload a valid, non-animated JPEG, PNG, WebP or AVIF image within the pixel limit.",
      );
    }

    const fileId = randomUUID();

    const imageFilename = `${fileId}.webp`;

    const thumbnailFilename = `${fileId}-thumb.webp`;

    const processed: ProcessedImage = {
      src: `${MEDIA_PREFIX}${imageFilename}`,

      thumbnailSrc: `${MEDIA_PREFIX}${thumbnailFilename}`,

      filename: basename(originalFilename.replace(/\\/g, "/")).slice(0, 255),

      mimeType: "image/webp",

      sizeBytes: fullImage.info.size,

      width: fullImage.info.width,

      height: fullImage.info.height,
    };

    try {
      await writeFile(join(storagePath, imageFilename), fullImage.data, {
        flag: "wx",
      });

      await writeFile(join(storagePath, thumbnailFilename), thumbnail, {
        flag: "wx",
      });
    } catch (error) {
      removeImageFiles(processed);

      throw error;
    }

    return processed;
  }

  // MEDIA QUERIES

  function listMedia() {
    return db
      .select()
      .from(media)
      .orderBy(desc(media.createdAt), desc(media.id))
      .all();
  }

  function getMedia(id: string) {
    return db.select().from(media).where(eq(media.id, id)).get();
  }

  function requireMedia(id: string): Media {
    const image = getMedia(id);

    if (!image) {
      throw new ContentError(
        404,
        "MEDIA_NOT_FOUND",
        "Media asset does not exist.",
      );
    }

    return image;
  }

  // UPLOAD IMAGE

  async function saveImage(
    id: string,
    buffer: Buffer,
    originalFilename: string,
    alt: string,
  ) {
    const processed = await processImage(buffer, originalFilename);
    const now = new Date();

    let created: boolean;

    try {
      const result = db
        .insert(media)
        .values({ id, ...processed, alt, createdAt: now, updatedAt: now })
        .onConflictDoNothing({ target: media.id })
        .run();

      created = result.changes === 1;
    } catch (error) {
      removeImageFiles(processed);
      throw error;
    }

    if (!created) removeImageFiles(processed);

    return { image: requireMedia(id), created };
  }

  async function uploadMedia(
    buffer: Buffer,
    originalFilename: string,
    alt = "",
  ) {
    const { image } = await saveImage(
      randomUUID(),
      buffer,
      originalFilename,
      alt,
    );
    return image;
  }

  async function importMedia(
    id: string,
    buffer: Buffer,
    originalFilename: string,
    alt: string,
  ) {
    const existing = getMedia(id);
    if (existing) return { image: existing, created: false };

    return saveImage(id, buffer, originalFilename, alt);
  }

  // UPDATE MEDIA METADATA

  function updateMedia(id: string, alt: string) {
    requireMedia(id);

    db.update(media)
      .set({
        alt,
        updatedAt: new Date(),
      })
      .where(eq(media.id, id))
      .run();

    return requireMedia(id);
  }

  // REPLACE IMAGE

  async function replaceMedia(
    id: string,
    buffer: Buffer,
    originalFilename: string,
    alt?: string,
  ) {
    requireMedia(id);

    const processed = await processImage(buffer, originalFilename);

    let previous: Media;

    try {
      previous = db.transaction((transaction) => {
        const existing = requireMedia(id);

        transaction
          .update(media)
          .set({
            ...processed,

            alt: alt ?? existing.alt,

            updatedAt: new Date(),
          })
          .where(eq(media.id, id))
          .run();

        return existing;
      });
    } catch (error) {
      removeImageFiles(processed);

      throw error;
    }

    removeImageFiles(previous);

    return requireMedia(id);
  }

  // FIND MEDIA REFERENCES

  function getMediaUsage(id: string) {
    requireMedia(id);

    const coverProjects = db
      .select({
        id: projects.id,
        title: projects.title,
        slug: projects.slug,
      })
      .from(projects)
      .where(eq(projects.coverMediaId, id))
      .all();

    const galleryProjects = db
      .select({
        id: projects.id,
        title: projects.title,
        slug: projects.slug,
      })
      .from(projectGallery)
      .innerJoin(projects, eq(projectGallery.projectId, projects.id))
      .where(eq(projectGallery.mediaId, id))
      .all();

    const websiteSections = site.findMediaUsage(id);

    return {
      coverProjects,
      galleryProjects,
      websiteSections,

      inUse:
        coverProjects.length > 0 ||
        galleryProjects.length > 0 ||
        websiteSections.length > 0,
    };
  }

  // DELETE IMAGE

  function deleteMedia(id: string): void {
    const deleted = db.transaction((transaction) => {
      const image = requireMedia(id);

      const usage = getMediaUsage(id);

      if (usage.inUse) {
        throw new ContentError(
          409,
          "MEDIA_IN_USE",
          "Remove this image from all projects and website sections before deleting it.",
        );
      }

      transaction.delete(media).where(eq(media.id, id)).run();

      return image;
    });

    removeImageFiles(deleted);
  }

  return {
    listMedia,
    getMedia,
    requireMedia,
    uploadMedia,
    importMedia,
    updateMedia,
    replaceMedia,
    getMediaUsage,
    deleteMedia,
  };
}
