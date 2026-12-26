export interface Administrator {
  id: string;
  email: string;
  name: string;
}

export interface AuthSession {
  administrator: Administrator;
  csrfToken: string;
  expiresAt: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ApiResponse<T> {
  data: T;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export interface MediaAsset {
  id: string;
  src: string;
  thumbnailSrc: string | null;
  filename: string;
  alt: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type PublicationStatus = "draft" | "published";

export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
  filename: string;
  width: number | null;
  height: number | null;
  position: number;
}

export interface Project {
  id: string;
  number: string;
  slug: string;
  title: string;
  subtitle: string;
  categoryId: string;
  category: Category;
  year: number;
  location: string;
  area: string;
  status: string;
  description: string;
  concept: string;
  coverMediaId: string | null;
  cover: MediaAsset | null;
  gallery: GalleryImage[];
  galleryMediaIds: string[];
  featured: boolean;
  publicationStatus: PublicationStatus;
  position: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SiteSection =
  | "homepage"
  | "studio"
  | "contact"
  | "branding"
  | "navigation"
  | "footer"
  | "seo";

export interface SiteDocument {
  section: SiteSection;
  content: unknown;
  assets: Record<
    string,
    {
      id: string;
      src: string;
      alt: string;
      width: number | null;
      height: number | null;
    }
  >;
  updatedAt: string;
}

export interface SiteSectionEntry {
  section: SiteSection;
  document: SiteDocument | null;
}

export type CategoryInput = Pick<Category, "name" | "slug" | "position">;

export type ProjectInput = Pick<
  Project,
  | "number"
  | "slug"
  | "title"
  | "subtitle"
  | "categoryId"
  | "year"
  | "location"
  | "area"
  | "status"
  | "description"
  | "concept"
  | "coverMediaId"
  | "galleryMediaIds"
  | "featured"
  | "publicationStatus"
  | "position"
>;

export interface ReorderItem {
  id: string;
  position: number;
}

export interface MediaProjectReference {
  id: string;
  title: string;
  slug: string;
}

export interface MediaUsage {
  coverProjects: MediaProjectReference[];
  galleryProjects: MediaProjectReference[];
  websiteSections: SiteSection[];
  inUse: boolean;
}
