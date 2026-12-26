import { randomUUID } from "node:crypto";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import type { DatabaseConnection } from "../database/client.js";

import {
  categories,
  media,
  projects,
  projectGallery,
} from "../database/schema.js";

import type { Project } from "../database/schema.js";

import type {
  CategoryInput,
  ProjectInput,
  ReorderInput,
} from "../validators/content.js";

export class ContentError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ContentError";
  }
}

export function createContentService(connection: DatabaseConnection) {
  const { db } = connection;

  // CATEGORIES

  function listCategories() {
    return db
      .select()
      .from(categories)
      .orderBy(asc(categories.position), asc(categories.name))
      .all();
  }

  function getCategory(id: string) {
    return db.select().from(categories).where(eq(categories.id, id)).get();
  }

  function requireCategory(id: string) {
    const category = getCategory(id);

    if (!category) {
      throw new ContentError(
        404,
        "CATEGORY_NOT_FOUND",
        "Category does not exist.",
      );
    }

    return category;
  }

  function createCategory(input: CategoryInput) {
    const now = new Date();
    const id = randomUUID();

    db.insert(categories)
      .values({
        id,
        ...input,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    return requireCategory(id);
  }

  function updateCategory(id: string, input: CategoryInput) {
    requireCategory(id);

    db.update(categories)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .run();

    return requireCategory(id);
  }

  function reorderCategories(input: ReorderInput) {
    db.transaction((transaction) => {
      for (const item of input.items) {
        requireCategory(item.id);

        transaction
          .update(categories)
          .set({
            position: item.position,
            updatedAt: new Date(),
          })
          .where(eq(categories.id, item.id))
          .run();
      }
    });

    return listCategories();
  }

  function deleteCategory(id: string) {
    requireCategory(id);

    const assignedProject = db
      .select({
        id: projects.id,
      })
      .from(projects)
      .where(eq(projects.categoryId, id))
      .get();

    if (assignedProject) {
      throw new ContentError(
        409,
        "CATEGORY_IN_USE",
        "Reassign projects before deleting this category.",
      );
    }

    db.delete(categories).where(eq(categories.id, id)).run();
  }

  // MEDIA

  function listMedia() {
    return db.select().from(media).orderBy(desc(media.createdAt)).all();
  }

  function getMedia(id: string) {
    return db.select().from(media).where(eq(media.id, id)).get();
  }

  // PROJECT SERIALIZATION

  function serializeProject(project: Project) {
    const category = requireCategory(project.categoryId);

    const cover = project.coverMediaId
      ? (getMedia(project.coverMediaId) ?? null)
      : null;

    const gallery = db
      .select({
        id: media.id,
        src: media.src,
        alt: media.alt,
        filename: media.filename,
        width: media.width,
        height: media.height,
        position: projectGallery.position,
      })
      .from(projectGallery)
      .innerJoin(media, eq(projectGallery.mediaId, media.id))
      .where(eq(projectGallery.projectId, project.id))
      .orderBy(asc(projectGallery.position))
      .all();

    return {
      ...project,
      category,
      cover,
      gallery,
      galleryMediaIds: gallery.map((image) => image.id),
    };
  }

  function serializePublicProject(project: Project) {
    const item = serializeProject(project);

    return {
      id: item.id,
      number: item.number,
      slug: item.slug,
      title: item.title,
      subtitle: item.subtitle,
      category: item.category.name,
      categorySlug: item.category.slug,
      year: item.year,
      location: item.location,
      area: item.area,
      status: item.status,
      description: item.description,
      concept: item.concept,
      featured: item.featured,

      cover: item.cover
        ? {
            src: item.cover.src,
            alt: item.cover.alt,
          }
        : null,

      gallery: item.gallery.map((image) => ({
        src: image.src,
        alt: image.alt,
      })),
    };
  }

  // PROJECT VALIDATION

  function validateReferences(input: ProjectInput) {
    requireCategory(input.categoryId);

    const mediaIds = [
      ...new Set([
        ...(input.coverMediaId ? [input.coverMediaId] : []),
        ...input.galleryMediaIds,
      ]),
    ];

    if (mediaIds.length === 0) {
      return;
    }

    const existingMedia = db
      .select({
        id: media.id,
      })
      .from(media)
      .where(inArray(media.id, mediaIds))
      .all();

    if (existingMedia.length !== mediaIds.length) {
      throw new ContentError(
        400,
        "INVALID_MEDIA_REFERENCE",
        "One or more selected images do not exist.",
      );
    }
  }

  function getProject(id: string) {
    return db.select().from(projects).where(eq(projects.id, id)).get();
  }

  function requireProject(id: string) {
    const project = getProject(id);

    if (!project) {
      throw new ContentError(
        404,
        "PROJECT_NOT_FOUND",
        "Project does not exist.",
      );
    }

    return project;
  }

  // ADMIN PROJECT QUERIES

  function listProjects() {
    return db
      .select()
      .from(projects)
      .orderBy(asc(projects.position), desc(projects.year), asc(projects.id))
      .all()
      .map(serializeProject);
  }

  function getProjectDetails(id: string) {
    return serializeProject(requireProject(id));
  }

  // CREATE PROJECT

  function createProject(input: ProjectInput) {
    const id = randomUUID();
    const now = new Date();

    const { galleryMediaIds, ...projectValues } = input;

    db.transaction((transaction) => {
      validateReferences(input);

      transaction
        .insert(projects)
        .values({
          id,
          ...projectValues,

          publishedAt: input.publicationStatus === "published" ? now : null,

          createdAt: now,
          updatedAt: now,
        })
        .run();

      if (galleryMediaIds.length > 0) {
        transaction
          .insert(projectGallery)
          .values(
            galleryMediaIds.map((mediaId, position) => ({
              id: randomUUID(),
              projectId: id,
              mediaId,
              position,
            })),
          )
          .run();
      }
    });

    return getProjectDetails(id);
  }

  // UPDATE PROJECT

  function updateProject(id: string, input: ProjectInput) {
    const existing = requireProject(id);

    const now = new Date();

    const { galleryMediaIds, ...projectValues } = input;

    db.transaction((transaction) => {
      validateReferences(input);

      transaction
        .update(projects)
        .set({
          ...projectValues,

          publishedAt:
            input.publicationStatus === "published"
              ? (existing.publishedAt ?? now)
              : null,

          updatedAt: now,
        })
        .where(eq(projects.id, id))
        .run();

      transaction
        .delete(projectGallery)
        .where(eq(projectGallery.projectId, id))
        .run();

      if (galleryMediaIds.length > 0) {
        transaction
          .insert(projectGallery)
          .values(
            galleryMediaIds.map((mediaId, position) => ({
              id: randomUUID(),
              projectId: id,
              mediaId,
              position,
            })),
          )
          .run();
      }
    });

    return getProjectDetails(id);
  }

  // DELETE PROJECT

  function deleteProject(id: string) {
    requireProject(id);

    db.delete(projects).where(eq(projects.id, id)).run();
  }

  // REORDER PROJECTS

  function reorderProjects(input: ReorderInput) {
    db.transaction((transaction) => {
      for (const item of input.items) {
        requireProject(item.id);

        transaction
          .update(projects)
          .set({
            position: item.position,
            updatedAt: new Date(),
          })
          .where(eq(projects.id, item.id))
          .run();
      }
    });

    return listProjects();
  }

  // PUBLIC CONTENT

  function listPublishedProjects(featuredOnly = false) {
    const condition = featuredOnly
      ? and(
          eq(projects.publicationStatus, "published"),
          eq(projects.featured, true),
        )
      : eq(projects.publicationStatus, "published");

    return db
      .select()
      .from(projects)
      .where(condition)
      .orderBy(asc(projects.position), desc(projects.year), asc(projects.id))
      .all()
      .map(serializePublicProject);
  }

  function getPublishedProject(slug: string) {
    const project = db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.slug, slug),
          eq(projects.publicationStatus, "published"),
        ),
      )
      .get();

    if (!project) {
      throw new ContentError(
        404,
        "PROJECT_NOT_FOUND",
        "Project does not exist.",
      );
    }

    return serializePublicProject(project);
  }

  function listPublicCategories() {
    return listCategories().map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      position: category.position,
    }));
  }

  return {
    listCategories,
    getCategory,
    createCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,

    listMedia,
    getMedia,

    listProjects,
    getProjectDetails,
    createProject,
    updateProject,
    deleteProject,
    reorderProjects,

    listPublishedProjects,
    getPublishedProject,
    listPublicCategories,
  };
}
