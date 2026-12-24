export type ProjectCategory =
  "Cultural" | "Residential" | "Experimental" | "Public";

export interface ProjectImage {
  src: string;
  alt: string;
}

export interface Project {
  id: string;
  number: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  year: number;
  location: string;
  area: string;
  status: string;
  description: string;
  concept: string;
  cover: ProjectImage;
  gallery: ProjectImage[];
  featured: boolean;
}
