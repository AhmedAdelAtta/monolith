import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(150)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and hyphens.",
  );

const identifierSchema = z.string().trim().min(1).max(100);

const positionSchema = z.number().int().min(0).max(100000);

export const categorySchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: slugSchema,
    position: positionSchema.default(0),
  })
  .strict();

export const projectSchema = z
  .object({
    number: z.string().trim().min(1).max(20),

    slug: slugSchema,

    title: z.string().trim().min(1).max(200),

    subtitle: z.string().trim().max(300).default(""),

    categoryId: identifierSchema,

    year: z.number().int().min(1800).max(2200),

    location: z.string().trim().max(200).default(""),

    area: z.string().trim().max(100).default(""),

    status: z.string().trim().min(1).max(100).default("Concept"),

    description: z.string().trim().max(10000).default(""),

    concept: z.string().trim().max(30000).default(""),

    coverMediaId: identifierSchema.nullable().default(null),

    galleryMediaIds: z.array(identifierSchema).max(50).default([]),

    featured: z.boolean().default(false),

    publicationStatus: z.enum(["draft", "published"]).default("draft"),

    position: positionSchema.default(0),
  })
  .strict()
  .superRefine((project, context) => {
    const uniqueGallery = new Set(project.galleryMediaIds);

    if (uniqueGallery.size !== project.galleryMediaIds.length) {
      context.addIssue({
        code: "custom",
        path: ["galleryMediaIds"],
        message: "Gallery images must be unique.",
      });
    }

    if (project.publicationStatus === "published") {
      if (!project.coverMediaId) {
        context.addIssue({
          code: "custom",
          path: ["coverMediaId"],
          message: "A published project requires a cover image.",
        });
      }

      if (!project.description) {
        context.addIssue({
          code: "custom",
          path: ["description"],
          message: "A published project requires a description.",
        });
      }
    }
  });

export const reorderSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: identifierSchema,
            position: positionSchema,
          })
          .strict(),
      )
      .min(1)
      .max(500),
  })
  .strict()
  .superRefine((value, context) => {
    const ids = value.items.map((item) => item.id);

    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        path: ["items"],
        message: "Duplicate identifiers are not allowed.",
      });
    }
  });

export type CategoryInput = z.infer<typeof categorySchema>;

export type ProjectInput = z.infer<typeof projectSchema>;

export type ReorderInput = z.infer<typeof reorderSchema>;
