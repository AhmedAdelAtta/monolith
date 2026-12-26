import type { SiteSection } from "../../types/api";

type TextField = {
  kind: "text" | "textarea" | "email";
  max: number;
  required?: boolean;
};

type ObjectField = {
  kind: "object";
  fields: Record<string, Field>;
  optional?: boolean;
};

type ListField = {
  kind: "list";
  item: Field;
  max: number;
  min?: number;
};

export type Field =
  TextField | ObjectField | ListField | { kind: "boolean" | "media" };

const text = (max = 200, required = false): TextField => ({
  kind: "text",
  max,
  required,
});
const paragraph = (max = 10000): TextField => ({ kind: "textarea", max });
const group = (
  fields: Record<string, Field>,
  optional = false,
): ObjectField => ({
  kind: "object",
  fields,
  optional,
});
const list = (item: Field, max: number, min = 0): ListField => ({
  kind: "list",
  item,
  max,
  min,
});

const heading = text(300, true);
const eyebrow = text();
const titleLines = list(text(80, true), 4, 1);
const media: Field = { kind: "media" };
const toggle: Field = { kind: "boolean" };
const email: Field = { kind: "email", max: 254 };
const href = text(2048, true);

const linkFields = { label: text(100, true), href, external: toggle };
const link = group(linkFields);
const social = group({ platform: text(100, true), href });
const principle = group({ title: heading, description: paragraph() });
const statistic = group({ value: text(30, true), label: text() });
const seoPage = group({
  title: text(150, true),
  description: paragraph(500),
  socialImageMediaId: media,
  noIndex: toggle,
});

export const siteFields = {
  homepage: {
    title: "Homepage",
    form: group({
      hero: group({
        eyebrow,
        titleLines,
        description: paragraph(),
        imageMediaId: media,
        imageLabel: text(),
        cta: link,
      }),
      manifesto: group({
        eyebrow,
        statement: heading,
        description: paragraph(),
      }),
      selectedWorks: group({
        eyebrow,
        title: heading,
        description: paragraph(),
        cta: link,
      }),
      philosophy: group({
        eyebrow,
        title: heading,
        description: paragraph(),
        imageMediaId: media,
        principles: list(principle, 8),
      }),
      studioPreview: group({
        eyebrow,
        title: heading,
        description: paragraph(),
        imageMediaId: media,
        statistics: list(statistic, 8),
        cta: link,
      }),
      contactCta: group({
        eyebrow,
        titleLines,
        description: paragraph(),
        cta: link,
      }),
    }),
  },
  studio: {
    title: "Studio",
    form: group({
      eyebrow,
      title: heading,
      introduction: paragraph(),
      heroMediaId: media,
      story: group({
        title: heading,
        description: paragraph(),
        imageMediaId: media,
      }),
      philosophy: group({
        title: heading,
        description: paragraph(),
        principles: list(principle, 12),
      }),
      statistics: list(statistic, 12),
      team: list(
        group({
          name: text(150, true),
          role: text(),
          biography: paragraph(),
          imageMediaId: media,
        }),
        30,
      ),
      cta: link,
    }),
  },
  contact: {
    title: "Contact",
    form: group({
      eyebrow,
      title: heading,
      introduction: paragraph(),
      email,
      phone: text(),
      address: paragraph(),
      officeHours: text(),
      imageMediaId: media,
      socialLinks: list(social, 15),
    }),
  },
  branding: {
    title: "Branding",
    form: group({
      siteName: text(100, true),
      tagline: text(),
      logoMediaId: media,
      faviconMediaId: media,
      defaultSocialImageMediaId: media,
    }),
  },
  navigation: {
    title: "Navigation",
    form: group({ links: list(link, 15), cta: group(linkFields, true) }),
  },
  footer: {
    title: "Footer",
    form: group({
      statement: paragraph(),
      copyright: text(),
      navigationLinks: list(link, 15),
      socialLinks: list(social, 15),
      contactEmail: email,
    }),
  },
  seo: {
    title: "SEO settings",
    form: group({
      default: seoPage,
      home: seoPage,
      projects: seoPage,
      projectDetails: seoPage,
      studio: seoPage,
      contact: seoPage,
    }),
  },
} satisfies Record<SiteSection, { title: string; form: ObjectField }>;

export type FieldValue =
  string | boolean | null | FieldValue[] | { [key: string]: FieldValue };

export function emptyObject(field: ObjectField): Record<string, FieldValue> {
  return Object.fromEntries(
    Object.entries(field.fields).map(([key, child]) => [
      key,
      emptyValue(child),
    ]),
  );
}

export function emptyValue(field: Field): FieldValue {
  switch (field.kind) {
    case "object":
      return field.optional ? null : emptyObject(field);
    case "list":
      return Array.from({ length: field.min ?? 0 }, () =>
        emptyValue(field.item),
      );
    case "media":
      return null;
    case "boolean":
      return false;
    default:
      return "";
  }
}

const fieldLabels: Record<string, string> = {
  cta: "Call to action",
  contactCta: "Contact call to action",
  noIndex: "Hide from search results",
  href: "Link URL",
  default: "Site defaults",
  defaultSocialImageMediaId: "Default social image",
};

export function fieldLabel(key: string): string {
  const words = key
    .replace(/MediaId$/, "")
    .replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return fieldLabels[key] ?? words.charAt(0).toUpperCase() + words.slice(1);
}
