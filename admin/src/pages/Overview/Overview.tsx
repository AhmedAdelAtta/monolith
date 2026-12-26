import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileText,
  Images,
  LoaderCircle,
  Plus,
  RefreshCw,
} from "lucide-react";

import { useQuery } from "@tanstack/react-query";

import { Link } from "react-router-dom";

import { api } from "../../services/api";

function formatCount(value: number) {
  return String(value).padStart(2, "0");
}

export default function Overview() {
  const dashboard = useQuery({
    queryKey: ["dashboard"],

    queryFn: async () => {
      const [projects, categories, media, sections] = await Promise.all([
        api.projects.list(),
        api.categories.list(),
        api.media.list(),
        api.site.list(),
      ]);

      return {
        projects,
        categories,
        media,
        sections,
      };
    },
  });

  if (dashboard.isPending) {
    return (
      <div className="page-state" role="status">
        <LoaderCircle size={28} className="spinner" />

        <p>Loading workspace...</p>
      </div>
    );
  }

  if (dashboard.isError) {
    return (
      <div className="page-state" role="alert">
        <h2>Unable to load workspace.</h2>

        <p className="muted-text">{dashboard.error.message}</p>

        <button
          type="button"
          className="button button-primary"
          onClick={() => void dashboard.refetch()}
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  const { projects, categories, media, sections } = dashboard.data;

  const published = projects.filter(
    (project) => project.publicationStatus === "published",
  );

  const drafts = projects.filter(
    (project) => project.publicationStatus === "draft",
  );

  const populatedSections = sections.filter(
    (section) => section.document !== null,
  );

  const recentProjects = [...projects]
    .sort(
      (first, second) =>
        new Date(second.updatedAt).getTime() -
        new Date(first.updatedAt).getTime(),
    )
    .slice(0, 5);

  const metrics = [
    {
      label: "Total projects",
      value: projects.length,
      detail: `${drafts.length} drafts`,
      icon: Building2,
      path: "/projects",
    },
    {
      label: "Published projects",
      value: published.length,
      detail: "Public portfolio",
      icon: CheckCircle2,
      path: "/projects",
    },
    {
      label: "Media assets",
      value: media.length,
      detail: "Local media library",
      icon: Images,
      path: "/media",
    },
    {
      label: "Content sections",
      value: populatedSections.length,
      detail: `${sections.length} available`,
      icon: FileText,
      path: "/content/homepage",
    },
  ];

  return (
    <div className="overview-page">
      <section className="page-heading">
        <div>
          <span className="technical-label">CONTENT MANAGEMENT / 01</span>

          <h1>
            Overview<span>.</span>
          </h1>

          <p className="muted-text">
            Manage your architectural portfolio and website.
          </p>
        </div>

        <button
          type="button"
          className="button button-outline"
          disabled={dashboard.isFetching}
          onClick={() => void dashboard.refetch()}
        >
          <RefreshCw
            size={16}
            className={dashboard.isFetching ? "spinner" : ""}
          />
          Refresh
        </button>
      </section>

      <section className="metrics-grid" aria-label="Workspace statistics">
        {metrics.map(({ label, value, detail, icon: Icon, path }) => (
          <Link to={path} className="metric-card" key={label}>
            <div className="metric-top">
              <span>{label}</span>

              <Icon size={18} />
            </div>

            <strong className="metric-value">{formatCount(value)}</strong>

            <div className="metric-bottom">
              <span>{detail}</span>

              <ArrowUpRight size={15} />
            </div>
          </Link>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent projects</h2>

              <p className="muted-text">Latest portfolio updates.</p>
            </div>

            <Link to="/projects" className="text-link">
              View all
              <ArrowRight size={15} />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="empty-state">
              <Building2 size={32} strokeWidth={1.2} />

              <h3>No projects yet.</h3>

              <p>Your architectural projects will appear here.</p>

              <Link to="/projects" className="button button-primary">
                <Plus size={16} />
                Manage projects
              </Link>
            </div>
          ) : (
            <div className="project-table-wrapper">
              <table className="project-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Year</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentProjects.map((project) => (
                    <tr key={project.id}>
                      <td>
                        <div className="project-cell">
                          <div className="project-thumbnail">
                            {project.cover ? (
                              <img
                                src={
                                  project.cover.thumbnailSrc ??
                                  project.cover.src
                                }
                                alt={project.cover.alt}
                              />
                            ) : (
                              <Building2 size={20} />
                            )}
                          </div>

                          <div>
                            <strong>{project.title}</strong>

                            <span>{project.category.name}</span>
                          </div>
                        </div>
                      </td>

                      <td>{project.year}</td>

                      <td>
                        <span
                          className={`status-pill ${project.publicationStatus}`}
                        >
                          {project.publicationStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Content readiness</h2>

              <p className="muted-text">Website configuration.</p>
            </div>
          </div>

          <div className="readiness-summary">
            <strong>
              {populatedSections.length}
              <span> / {sections.length}</span>
            </strong>

            <p>Configured sections</p>

            <progress
              className="readiness-progress"
              value={populatedSections.length}
              max={sections.length || 1}
              aria-label="Configured website sections"
            />
          </div>

          <div className="readiness-list">
            {sections.map((section) => (
              <div className="readiness-item" key={section.section}>
                <span>{section.section}</span>

                <span
                  className={`readiness-status ${
                    section.document ? "is-ready" : ""
                  }`}
                >
                  {section.document ? "Configured" : "Pending"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="dashboard-panel quick-actions">
        <div className="panel-heading">
          <div>
            <h2>Workspace</h2>

            <p className="muted-text">Manage your content collections.</p>
          </div>
        </div>

        <div className="quick-actions-grid">
          <Link to="/projects">
            <Building2 size={21} />

            <div>
              <strong>Projects</strong>
              <span>{projects.length} projects</span>
            </div>

            <ArrowUpRight size={17} />
          </Link>

          <Link to="/categories">
            <FileText size={21} />

            <div>
              <strong>Categories</strong>
              <span>{categories.length} categories</span>
            </div>

            <ArrowUpRight size={17} />
          </Link>

          <Link to="/media">
            <Images size={21} />

            <div>
              <strong>Media library</strong>
              <span>{media.length} assets</span>
            </div>

            <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
}
