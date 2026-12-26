import starterProjects from "./starter-projects.json";
import type { Project } from "../types/project";

export const projects: Project[] = starterProjects;

export const featuredProjects = projects.filter((project) => project.featured);

export function getProjectBySlug(slug: string) {
  return projects.find((project) => project.slug === slug);
}
