import { z } from "zod";

// SHARED CONTENT FIELDS

const shortText = z.string().trim().max(200);

const heading = z.string().trim().min(1).max(300);

const longText = z.string().trim().max(10000);

const mediaId = z.string().trim().min(1).max(100).nullable().default(null);

const safeUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    if (/[\s\\]/.test(value)) {
      return false;
    }

    if ([...value].some((character) => character.charCodeAt(0) < 32)) {
      return false;
    }

    if (value.startsWith("/") && !value.startsWith("//")) {
      return true;
    }

    if (value.startsWith("#")) {
      return true;
    }

    try {
      const url = new URL(value);

      return ["https:", "mailto:", "tel:"].includes(url.protocol);
    } catch {
      return false;
    }
  }, "Enter a valid and safe URL.");

const linkSchema = z
  .object({
    label: z.string().trim().min(1).max(100),
    href: safeUrl,
    external: z.boolean().default(false),
  })
  .strict();

const statisticSchema = z
  .object({
    value: z.string().trim().min(1).max(30),
    label: shortText,
  })
  .strict();

const principleSchema = z
  .object({
    title: heading,
    description: longText.default(""),
  })
  .strict();

const socialLinkSchema = z
  .object({
    platform: z.string().trim().min(1).max(100),
    href: safeUrl,
  })
  .strict();

// HOMEPAGE

export const homepageSchema = z
  .object({
    hero: z
      .object({
        eyebrow: shortText,

        titleLines: z.array(z.string().trim().min(1).max(80)).min(1).max(4),

        description: longText,

        imageMediaId: mediaId,

        imageLabel: shortText.default(""),

        cta: linkSchema,
      })
      .strict(),

    manifesto: z
      .object({
        eyebrow: shortText,

        statement: heading,

        description: longText.default(""),
      })
      .strict(),

    selectedWorks: z
      .object({
        eyebrow: shortText,

        title: heading,

        description: longText.default(""),

        cta: linkSchema,
      })
      .strict(),

    philosophy: z
      .object({
        eyebrow: shortText,

        title: heading,

        description: longText,

        imageMediaId: mediaId,

        principles: z.array(principleSchema).max(8),
      })
      .strict(),

    studioPreview: z
      .object({
        eyebrow: shortText,

        title: heading,

        description: longText,

        imageMediaId: mediaId,

        statistics: z.array(statisticSchema).max(8),

        cta: linkSchema,
      })
      .strict(),

    contactCta: z
      .object({
        eyebrow: shortText,

        titleLines: z.array(z.string().trim().min(1).max(80)).min(1).max(4),

        description: longText.default(""),

        cta: linkSchema,
      })
      .strict(),
  })
  .strict();

// STUDIO PAGE

export const studioSchema = z
  .object({
    eyebrow: shortText,

    title: heading,

    introduction: longText,

    heroMediaId: mediaId,

    story: z
      .object({
        title: heading,
        description: longText,
        imageMediaId: mediaId,
      })
      .strict(),

    philosophy: z
      .object({
        title: heading,
        description: longText,

        principles: z.array(principleSchema).max(12),
      })
      .strict(),

    statistics: z.array(statisticSchema).max(12),

    team: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(150),
            role: shortText,
            biography: longText.default(""),
            imageMediaId: mediaId,
          })
          .strict(),
      )
      .max(30),

    cta: linkSchema,
  })
  .strict();

// CONTACT PAGE

export const contactSchema = z
  .object({
    eyebrow: shortText,

    title: heading,

    introduction: longText,

    email: z.string().trim().email().max(254).or(z.literal("")),

    phone: shortText.default(""),

    address: longText.default(""),

    officeHours: shortText.default(""),

    imageMediaId: mediaId,

    socialLinks: z.array(socialLinkSchema).max(15),
  })
  .strict();

// BRANDING

export const brandingSchema = z
  .object({
    siteName: z.string().trim().min(1).max(100),

    tagline: shortText,

    logoMediaId: mediaId,

    faviconMediaId: mediaId,

    defaultSocialImageMediaId: mediaId,
  })
  .strict();

// NAVIGATION

export const navigationSchema = z
  .object({
    links: z.array(linkSchema).max(15),

    cta: linkSchema.nullable().default(null),
  })
  .strict();

// FOOTER

export const footerSchema = z
  .object({
    statement: longText,

    copyright: shortText,

    navigationLinks: z.array(linkSchema).max(15),

    socialLinks: z.array(socialLinkSchema).max(15),

    contactEmail: z.string().trim().email().max(254).or(z.literal("")),
  })
  .strict();

// SEO

const seoPageSchema = z
  .object({
    title: z.string().trim().min(1).max(150),

    description: z.string().trim().max(500),

    socialImageMediaId: mediaId,

    noIndex: z.boolean().default(false),
  })
  .strict();

export const seoSchema = z
  .object({
    default: seoPageSchema,

    home: seoPageSchema,

    projects: seoPageSchema,

    projectDetails: seoPageSchema,

    studio: seoPageSchema,

    contact: seoPageSchema,
  })
  .strict();

// CONTENT REGISTRY

export const siteSectionSchema = z.enum([
  "homepage",
  "studio",
  "contact",
  "branding",
  "navigation",
  "footer",
  "seo",
]);

export const siteSchemas = {
  homepage: homepageSchema,
  studio: studioSchema,
  contact: contactSchema,
  branding: brandingSchema,
  navigation: navigationSchema,
  footer: footerSchema,
  seo: seoSchema,
} as const;

// EXPORTED TYPES

export type SiteSection = z.infer<typeof siteSectionSchema>;

export type HomepageContent = z.infer<typeof homepageSchema>;

export type StudioContent = z.infer<typeof studioSchema>;

export type ContactContent = z.infer<typeof contactSchema>;

export type BrandingContent = z.infer<typeof brandingSchema>;

export type NavigationContent = z.infer<typeof navigationSchema>;

export type FooterContent = z.infer<typeof footerSchema>;

export type SeoContent = z.infer<typeof seoSchema>;
