import { useState } from "react";
import { Link } from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  Building2,
  ImageOff,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";

import { api } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import SortableList from "../../components/content/SortableList";

import type { Project } from "../../types/api";

export default function Projects() {
  const auth = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [publication, setPublication] = useState("");

  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: api.projects.list,
  });

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: api.categories.list,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      api.projects.remove(id, auth.session?.csrfToken ?? ""),

    onSuccess: async () => {
      await queryClient.invalidateQueries();
    },
  });

  const reorder = useMutation({
    mutationFn: (items: Project[]) =>
      api.projects.reorder(
        items.map((item, position) => ({
          id: item.id,
          position,
        })),
        auth.session?.csrfToken ?? "",
      ),

    onSuccess: async (items) => {
      queryClient.setQueryData(["projects"], items);

      await queryClient.invalidateQueries();
    },
  });

  const allProjects = projects.data ?? [];

  const filtered = allProjects.filter((project) => {
    const matchesSearch =
      `${project.title} ${project.number} ${project.location} ${project.slug}`
        .toLowerCase()
        .includes(search.trim().toLowerCase());

    return (
      matchesSearch &&
      (!category || project.categoryId === category) &&
      (!publication || project.publicationStatus === publication)
    );
  });

  const isFiltered = Boolean(search.trim() || category || publication);

  const busy = remove.isPending || reorder.isPending;

  const error =
    projects.error ?? categories.error ?? remove.error ?? reorder.error;

  function deleteProject(project: Project) {
    if (
      window.confirm(
        `Delete "${project.title}" permanently? Its media assets will be retained.`,
      )
    ) {
      remove.mutate(project.id);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="technical-label">Portfolio / Management</span>

          <h1>
            Projects<span>.</span>
          </h1>

          <p className="muted-text">
            Manage architectural projects and publication.
          </p>
        </div>

        <Link to="/projects/new" className="button button-primary">
          <Plus size={16} />
          New project
        </Link>
      </div>

      <section className="dashboard-panel">
        <div className="content-toolbar">
          <div className="content-search">
            <Search size={16} />

            <input
              aria-label="Search projects"
              type="search"
              placeholder="Search projects..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="content-input"
            aria-label="Filter by category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>

            {(categories.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            className="content-input"
            aria-label="Filter by publication status"
            value={publication}
            onChange={(event) => setPublication(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div className="content-list-summary">
          <span>
            {filtered.length} of {allProjects.length} projects
          </span>

          <span>
            {isFiltered
              ? "Clear filters to reorder"
              : "Drag items to change display order"}
          </span>
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error.message}
          </p>
        )}

        {projects.isPending ? (
          <div className="empty-state">
            <LoaderCircle size={24} className="spinner" />
            <p>Loading projects...</p>
          </div>
        ) : !projects.isError && filtered.length === 0 ? (
          <div className="empty-state">
            <Building2 size={32} />

            <h3>
              {isFiltered
                ? "No matching projects"
                : "Your portfolio starts here"}
            </h3>

            <p>
              {isFiltered
                ? "Try changing your search or filters."
                : "Create your first architectural project."}
            </p>

            {!isFiltered && (
              <Link to="/projects/new" className="button button-primary">
                <Plus size={16} />
                Create project
              </Link>
            )}
          </div>
        ) : (
          <SortableList
            items={filtered}
            disabled={isFiltered || busy}
            onReorder={(items) => reorder.mutate(items)}
            renderItem={(project) => (
              <div className="management-project-row">
                <div className="management-thumbnail">
                  {project.cover ? (
                    <img
                      src={project.cover.thumbnailSrc ?? project.cover.src}
                      alt={project.cover.alt}
                      loading="lazy"
                    />
                  ) : (
                    <ImageOff size={20} />
                  )}
                </div>

                <div className="management-project-title">
                  <Link to={`/projects/${project.id}/edit`}>
                    {project.title}
                  </Link>

                  <span>
                    {project.number} / {project.category.name}
                    {" / "}
                    {project.year}
                  </span>
                </div>

                <div className="management-project-status">
                  <span className={`status-pill ${project.publicationStatus}`}>
                    {project.publicationStatus}
                  </span>

                  {project.featured && (
                    <span className="featured-label" title="Featured project">
                      <Star size={13} />
                      Featured
                    </span>
                  )}
                </div>

                <div className="management-actions">
                  <Link
                    className="icon-button"
                    to={`/projects/${project.id}/edit`}
                    aria-label={`Edit ${project.title}`}
                    title="Edit project"
                  >
                    <Pencil size={16} />
                  </Link>

                  <button
                    type="button"
                    className="icon-button danger-action"
                    aria-label={`Delete ${project.title}`}
                    title="Delete project"
                    disabled={busy}
                    onClick={() => deleteProject(project)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            )}
          />
        )}
      </section>
    </>
  );
}
