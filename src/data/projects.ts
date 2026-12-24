import type { Project } from "../types/project";

export const projects: Project[] = [
  {
    id: "project-001",
    number: "01",
    slug: "the-void",
    title: "The Void",
    subtitle: "Architecture through absence.",
    category: "Cultural",
    year: 2026,
    location: "AlUla, Saudi Arabia",
    area: "8,400 m²",
    status: "Concept",
    description:
      "A monumental cultural institution shaped by the relationship between solid mass and empty space.",
    concept:
      "The Void investigates absence as an architectural material. Massive concrete volumes frame a central emptiness, allowing light, shadow and movement to define the experience.",
    cover: {
      src: "/images/projects/the-void/cover.webp",
      alt: "Monumental concrete museum with a vast central opening",
    },
    gallery: [],
    featured: true,
  },
  {
    id: "project-002",
    number: "02",
    slug: "still-house",
    title: "Still House",
    subtitle: "A dialogue with silence.",
    category: "Residential",
    year: 2025,
    location: "Joshua Tree, California",
    area: "620 m²",
    status: "Concept",
    description:
      "A secluded residence that dissolves the boundaries between architecture, landscape and stillness.",
    concept:
      "Still House reduces domestic architecture to its essential elements. Horizontal planes, restrained materials and carefully framed views create a quiet relationship with the surrounding desert.",
    cover: {
      src: "/images/projects/still-house/cover.webp",
      alt: "Minimalist concrete residence in a rocky desert landscape",
    },
    gallery: [],
    featured: true,
  },
  {
    id: "project-003",
    number: "03",
    slug: "fracture",
    title: "Fracture",
    subtitle: "Geometry without convention.",
    category: "Experimental",
    year: 2025,
    location: "Rotterdam, Netherlands",
    area: "2,100 m²",
    status: "Concept",
    description:
      "An experimental pavilion formed through intersecting volumes, fractured surfaces and unexpected spatial relationships.",
    concept:
      "Fracture challenges the perceived stability of architecture. Angular concrete planes create tension between gravity, structure and movement.",
    cover: {
      src: "/images/projects/fracture/cover.webp",
      alt: "Angular concrete pavilion with intersecting structural planes",
    },
    gallery: [],
    featured: true,
  },
  {
    id: "project-004",
    number: "04",
    slug: "the-archive",
    title: "The Archive",
    subtitle: "A monument to knowledge.",
    category: "Public",
    year: 2024,
    location: "Copenhagen, Denmark",
    area: "12,600 m²",
    status: "Concept",
    description:
      "A contemporary library where structural repetition establishes a rhythm of discovery and reflection.",
    concept:
      "The Archive translates the order of knowledge into architectural form. Repeated columns, filtered daylight and expansive interior spaces establish a contemplative public environment.",
    cover: {
      src: "/images/projects/the-archive/cover.webp",
      alt: "Monumental concrete library with repeating columns and skylights",
    },
    gallery: [],
    featured: true,
  },
];

export const featuredProjects = projects.filter((project) => project.featured);

export function getProjectBySlug(slug: string) {
  return projects.find((project) => project.slug === slug);
}
