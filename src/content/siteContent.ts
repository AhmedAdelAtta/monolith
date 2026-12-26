import { createContext, useContext } from "react";
import starter from "../data/starter-site.json";
import { projects } from "../data/projects";
import type { Project, ProjectImage } from "../types/project";

export interface ContentLink {
  label: string;
  href: string;
  external: boolean;
}

interface SocialLink {
  platform: string;
  href: string;
}

type MediaId = string | null;
type Principle = { title: string; description: string };
type Statistic = { value: string; label: string };
type SeoPage = {
  title: string;
  description: string;
  socialImageMediaId: MediaId;
  noIndex: boolean;
};
type SeoKey =
  "default" | "home" | "projects" | "projectDetails" | "studio" | "contact";

export interface SiteContent {
  homepage: {
    hero: {
      eyebrow: string;
      titleLines: string[];
      description: string;
      imageMediaId: MediaId;
      imageLabel: string;
      cta: ContentLink;
    };
    manifesto: { eyebrow: string; statement: string; description: string };
    selectedWorks: {
      eyebrow: string;
      title: string;
      description: string;
      cta: ContentLink;
    };
    philosophy: {
      eyebrow: string;
      title: string;
      description: string;
      imageMediaId: MediaId;
      principles: Principle[];
    };
    studioPreview: {
      eyebrow: string;
      title: string;
      description: string;
      imageMediaId: MediaId;
      statistics: Statistic[];
      cta: ContentLink;
    };
    contactCta: {
      eyebrow: string;
      titleLines: string[];
      description: string;
      cta: ContentLink;
    };
  };
  studio: {
    eyebrow: string;
    title: string;
    introduction: string;
    heroMediaId: MediaId;
    story: { title: string; description: string; imageMediaId: MediaId };
    philosophy: { title: string; description: string; principles: Principle[] };
    statistics: Statistic[];
    team: {
      name: string;
      role: string;
      biography: string;
      imageMediaId: MediaId;
    }[];
    cta: ContentLink;
  };
  contact: {
    eyebrow: string;
    title: string;
    introduction: string;
    email: string;
    phone: string;
    address: string;
    officeHours: string;
    imageMediaId: MediaId;
    socialLinks: SocialLink[];
  };
  branding: {
    siteName: string;
    tagline: string;
    logoMediaId: MediaId;
    faviconMediaId: MediaId;
    defaultSocialImageMediaId: MediaId;
  };
  navigation: { links: ContentLink[]; cta: ContentLink | null };
  footer: {
    statement: string;
    copyright: string;
    navigationLinks: ContentLink[];
    socialLinks: SocialLink[];
    contactEmail: string;
  };
  seo: Record<SeoKey, SeoPage>;
}

export type SiteDocuments = {
  [K in keyof SiteContent]: {
    content: SiteContent[K];
    assets: Record<string, ProjectImage>;
  } | null;
};

export interface PublicContent {
  documents: Partial<SiteDocuments>;
  projects: Project[];
}

export const fallback = { documents: {}, projects } satisfies PublicContent;
export const siteDefaults: SiteContent = starter;

export const PublicContentContext = createContext<PublicContent | null>(null);

export function usePublicContent() {
  return useContext(PublicContentContext);
}

export function useProjects(): Project[] | undefined {
  return usePublicContent()?.projects;
}

export function useSection<K extends keyof SiteContent>(section: K) {
  const document = usePublicContent()?.documents[section];

  return {
    content: document?.content ?? siteDefaults[section],
    image(id: MediaId, fallbackImage?: ProjectImage) {
      if (!document) return fallbackImage;
      return id ? document.assets[id] : undefined;
    },
  };
}

async function readData<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/v1/public/${path}`, { signal });
  if (!response.ok)
    throw new Error(`Content request failed: ${response.status}`);
  const envelope = (await response.json()) as { data: T };
  if (envelope.data == null) throw new Error("Content response is empty.");
  return envelope.data;
}

export async function loadPublicContent(
  signal: AbortSignal,
): Promise<PublicContent> {
  const [documents, catalogue] = await Promise.allSettled([
    readData<SiteDocuments>("site", signal),
    readData<Project[]>("projects", signal),
  ]);

  return {
    documents:
      documents.status === "fulfilled" ? documents.value : fallback.documents,
    projects:
      catalogue.status === "fulfilled" ? catalogue.value : fallback.projects,
  };
}
