import { eq, inArray } from "drizzle-orm";

import type { DatabaseConnection } from "../database/client.js";

import { media, siteSettings } from "../database/schema.js";

import { siteSchemas, siteSectionSchema } from "../validators/site.js";

import type { SiteSection } from "../validators/site.js";

import { ContentError } from "./content.js";

const SITE_PREFIX = "site.content.";

// MEDIA REFERENCE COLLECTION

export function collectMediaReferences(value: unknown): string[] {
  const references = new Set<string>();

  function visit(item: unknown): void {
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }

    if (!item || typeof item !== "object") {
      return;
    }

    for (const [key, child] of Object.entries(item)) {
      if (
        key.endsWith("MediaId") &&
        typeof child === "string" &&
        child.length > 0
      ) {
        references.add(child);
      } else {
        visit(child);
      }
    }
  }

  visit(value);

  return [...references];
}

// WEBSITE CONTENT SERVICE

export function createSiteService(connection: DatabaseConnection) {
  const { db } = connection;

  function settingKey(section: SiteSection): string {
    return `${SITE_PREFIX}${section}`;
  }

  // RESOLVE MEDIA REFERENCES

  function resolveMedia(content: unknown) {
    const ids = collectMediaReferences(content);

    if (ids.length === 0) {
      return {};
    }

    const assets = db
      .select({
        id: media.id,
        src: media.src,
        alt: media.alt,
        width: media.width,
        height: media.height,
      })
      .from(media)
      .where(inArray(media.id, ids))
      .all();

    return Object.fromEntries(assets.map((asset) => [asset.id, asset]));
  }

  // VALIDATE MEDIA REFERENCES

  function validateMediaReferences(content: unknown): void {
    const ids = collectMediaReferences(content);

    if (ids.length === 0) {
      return;
    }

    const assets = db
      .select({
        id: media.id,
      })
      .from(media)
      .where(inArray(media.id, ids))
      .all();

    if (assets.length !== ids.length) {
      throw new ContentError(
        400,
        "INVALID_MEDIA_REFERENCE",
        "One or more selected images do not exist.",
      );
    }
  }

  // GET CONTENT DOCUMENT

  function getSection(section: SiteSection) {
    const record = db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, settingKey(section)))
      .get();

    if (!record) {
      return null;
    }

    const raw: unknown = JSON.parse(record.value);

    const result = siteSchemas[section].safeParse(raw);

    if (!result.success) {
      throw new ContentError(
        500,
        "INVALID_STORED_CONTENT",
        `Stored content for ${section} is invalid.`,
      );
    }

    return {
      section,
      content: result.data,
      assets: resolveMedia(result.data),
      updatedAt: record.updatedAt,
    };
  }

  // LIST CONTENT DOCUMENTS

  function listSections() {
    return siteSectionSchema.options.map((section) => ({
      section,
      document: getSection(section),
    }));
  }

  // CREATE OR UPDATE CONTENT DOCUMENT

  function updateSection(section: SiteSection, input: unknown) {
    const content = siteSchemas[section].parse(input);

    const now = new Date();

    db.transaction((transaction) => {
      validateMediaReferences(content);

      transaction
        .insert(siteSettings)
        .values({
          key: settingKey(section),
          value: JSON.stringify(content),
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: siteSettings.key,

          set: {
            value: JSON.stringify(content),
            updatedAt: now,
          },
        })
        .run();
    });

    return getSection(section);
  }

  // PUBLIC CONTENT DOCUMENT

  function getPublicSection(section: SiteSection) {
    const document = getSection(section);

    if (!document) {
      return null;
    }

    return {
      content: document.content,
      assets: document.assets,
    };
  }

  // COMPLETE PUBLIC WEBSITE CONTENT

  function getPublicSite() {
    return Object.fromEntries(
      siteSectionSchema.options.map((section) => [
        section,
        getPublicSection(section),
      ]),
    );
  }

  // FIND MEDIA USAGE

  function findMediaUsage(mediaId: string) {
    return siteSectionSchema.options.filter((section) => {
      const document = getSection(section);

      if (!document) {
        return false;
      }

      return collectMediaReferences(document.content).includes(mediaId);
    });
  }

  return {
    getSection,
    listSections,
    updateSection,
    getPublicSection,
    getPublicSite,
    findMediaUsage,
  };
}
