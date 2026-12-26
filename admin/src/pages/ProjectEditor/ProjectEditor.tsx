import { useState } from "react";
import type { FormEvent } from "react";

import { Link, useNavigate, useParams } from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ArrowLeft,
  ImagePlus,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";

import { z } from "zod";

import { api, ApiError } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

import MediaPicker from "../../components/content/MediaPicker";
import SortableList from "../../components/content/SortableList";

import type {
  Category,
  MediaAsset,
  Project,
  ProjectInput,
} from "../../types/api";

const projectSchema = z
  .object({
    number: z.string().trim().min(1).max(20),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(150)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Use lowercase letters, numbers and hyphens.",
      ),
    title: z.string().trim().min(1).max(200),
    subtitle: z.string().trim().max(300),
    categoryId: z.string().min(1).max(100),
    year: z.number().int().min(1800).max(2200),
    location: z.string().trim().max(200),
    area: z.string().trim().max(100),
    status: z.string().trim().min(1).max(100),
    description: z.string().trim().max(10000),
    concept: z.string().trim().max(30000),
    coverMediaId: z.string().min(1).max(100).nullable(),
    galleryMediaIds: z.array(z.string().min(1).max(100)).max(50),
    featured: z.boolean(),
    publicationStatus: z.enum(["draft", "published"]),
    position: z.number().int().min(0).max(100000),
  })
  .strict()
  .superRefine((project, context) => {
    if (
      new Set(project.galleryMediaIds).size !== project.galleryMediaIds.length
    ) {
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

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createInitialValues(
  project: Project | null,
  categories: Category[],
  projects: Project[],
): ProjectInput {
  if (project) {
    return {
      number: project.number,
      slug: project.slug,
      title: project.title,
      subtitle: project.subtitle,
      categoryId: project.categoryId,
      year: project.year,
      location: project.location,
      area: project.area,
      status: project.status,
      description: project.description,
      concept: project.concept,
      coverMediaId: project.coverMediaId,
      galleryMediaIds: [...project.galleryMediaIds],
      featured: project.featured,
      publicationStatus: project.publicationStatus,
      position: project.position,
    };
  }

  const nextNumber =
    Math.max(
      0,
      ...projects.map((item) => Number.parseInt(item.number, 10) || 0),
    ) + 1;

  return {
    number: String(nextNumber).padStart(2, "0"),
    slug: "",
    title: "",
    subtitle: "",
    categoryId: categories[0]?.id ?? "",
    year: new Date().getFullYear(),
    location: "",
    area: "",
    status: "Concept",
    description: "",
    concept: "",
    coverMediaId: null,
    galleryMediaIds: [],
    featured: false,
    publicationStatus: "draft",
    position: Math.max(-1, ...projects.map((item) => item.position)) + 1,
  };
}

interface ProjectFormProps {
  project: Project | null;
  categories: Category[];
  projects: Project[];
  media: MediaAsset[];
}

function ProjectForm({
  project,
  categories,
  projects,
  media,
}: ProjectFormProps) {
  const auth = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [values, setValues] = useState<ProjectInput>(() =>
    createInitialValues(project, categories, projects),
  );

  const [slugEdited, setSlugEdited] = useState(Boolean(project));

  const [picker, setPicker] = useState<"cover" | "gallery" | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: (input: ProjectInput) =>
      project
        ? api.projects.update(project.id, input, auth.session?.csrfToken ?? "")
        : api.projects.create(input, auth.session?.csrfToken ?? ""),

    onSuccess: async () => {
      await queryClient.invalidateQueries();
      navigate("/projects");
    },

    onError: (error) => {
      if (error instanceof ApiError) {
        setErrors(
          Object.fromEntries(
            error.details.map((detail) => [detail.path, detail.message]),
          ),
        );
      }
    },
  });

  function update<K extends keyof ProjectInput>(
    key: K,
    value: ProjectInput[K],
  ) {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));

    setErrors((current) => ({
      ...current,
      [key]: "",
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = projectSchema.safeParse(values);

    if (!result.success) {
      setErrors(
        Object.fromEntries(
          result.error.issues.map((issue) => [
            issue.path.join("."),
            issue.message,
          ]),
        ),
      );

      return;
    }

    setErrors({});
    save.mutate(result.data);
  }

  const cover = media.find((asset) => asset.id === values.coverMediaId);

  const gallery = values.galleryMediaIds.map((id) => ({
    id,
    asset: media.find((item) => item.id === id),
  }));

  function selectMedia(asset: MediaAsset) {
    if (picker === "cover") {
      update("coverMediaId", asset.id);
    } else if (
      picker === "gallery" &&
      !values.galleryMediaIds.includes(asset.id) &&
      values.galleryMediaIds.length < 50
    ) {
      update("galleryMediaIds", [...values.galleryMediaIds, asset.id]);
    }

    setPicker(null);
  }

  function fieldError(name: string) {
    return errors[name] ? (
      <span className="field-error">{errors[name]}</span>
    ) : null;
  }

  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <>
      <Link to="/projects" className="editor-back-link">
        <ArrowLeft size={16} />
        Back to projects
      </Link>

      <div className="page-heading">
        <div>
          <span className="technical-label">Portfolio / Project editor</span>

          <h1>
            {project ? "Edit project" : "New project"}
            <span>.</span>
          </h1>

          <p className="muted-text">
            {project ? project.title : "Create a new architectural case study."}
          </p>
        </div>

        <span className={`status-pill ${values.publicationStatus}`}>
          {values.publicationStatus}
        </span>
      </div>

      {categories.length === 0 && (
        <div className="error-message editor-notice">
          Create a category before saving a project.{" "}
          <Link to="/categories" className="text-link">
            Manage categories
          </Link>
        </div>
      )}

      <form onSubmit={submit}>
        <fieldset className="editor-fieldset" disabled={save.isPending}>
          <div className="editor-layout">
            <div className="editor-main-column">
              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <span className="technical-label">01 / Identity</span>
                    <h2>Project information</h2>
                  </div>
                </div>

                <div className="editor-fields">
                  <div className="form-field">
                    <label htmlFor="project-title">Project title *</label>

                    <input
                      id="project-title"
                      value={values.title}
                      required
                      maxLength={200}
                      onChange={(event) => {
                        const title = event.target.value;

                        update("title", title);

                        if (!slugEdited) {
                          update("slug", slugify(title));
                        }
                      }}
                    />

                    {fieldError("title")}
                  </div>

                  <div className="form-field">
                    <label htmlFor="project-subtitle">Subtitle</label>

                    <input
                      id="project-subtitle"
                      value={values.subtitle}
                      maxLength={300}
                      onChange={(event) =>
                        update("subtitle", event.target.value)
                      }
                    />
                  </div>

                  <div className="editor-two-columns">
                    <div className="form-field">
                      <label htmlFor="project-number">Project number *</label>

                      <input
                        id="project-number"
                        value={values.number}
                        required
                        maxLength={20}
                        onChange={(event) =>
                          update("number", event.target.value)
                        }
                      />

                      {fieldError("number")}
                    </div>

                    <div className="form-field">
                      <label htmlFor="project-slug">URL slug *</label>

                      <input
                        id="project-slug"
                        value={values.slug}
                        required
                        maxLength={150}
                        onChange={(event) => {
                          setSlugEdited(true);
                          update("slug", event.target.value);
                        }}
                      />

                      {fieldError("slug")}
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="project-category">Category *</label>

                    <select
                      id="project-category"
                      value={values.categoryId}
                      required
                      onChange={(event) =>
                        update("categoryId", event.target.value)
                      }
                    >
                      <option value="">Select a category</option>

                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>

                    {fieldError("categoryId")}
                  </div>
                </div>
              </section>

              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <span className="technical-label">02 / Specifications</span>
                    <h2>Architectural details</h2>
                  </div>
                </div>

                <div className="editor-two-columns">
                  <div className="form-field">
                    <label htmlFor="project-year">Year *</label>

                    <input
                      id="project-year"
                      type="number"
                      min={1800}
                      max={2200}
                      required
                      value={Number.isNaN(values.year) ? "" : values.year}
                      onChange={(event) =>
                        update("year", event.target.valueAsNumber)
                      }
                    />

                    {fieldError("year")}
                  </div>

                  <div className="form-field">
                    <label htmlFor="project-status">
                      Architectural status *
                    </label>

                    <input
                      id="project-status"
                      value={values.status}
                      required
                      maxLength={100}
                      placeholder="Concept, completed..."
                      onChange={(event) => update("status", event.target.value)}
                    />

                    {fieldError("status")}
                  </div>

                  <div className="form-field">
                    <label htmlFor="project-location">Location</label>

                    <input
                      id="project-location"
                      value={values.location}
                      maxLength={200}
                      onChange={(event) =>
                        update("location", event.target.value)
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="project-area">Area</label>

                    <input
                      id="project-area"
                      value={values.area}
                      maxLength={100}
                      placeholder="8,400 m²"
                      onChange={(event) => update("area", event.target.value)}
                    />
                  </div>
                </div>
              </section>

              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <span className="technical-label">03 / Narrative</span>
                    <h2>Project content</h2>
                  </div>
                </div>

                <div className="editor-fields">
                  <div className="form-field">
                    <label htmlFor="project-description">Description</label>

                    <textarea
                      id="project-description"
                      rows={5}
                      maxLength={10000}
                      value={values.description}
                      onChange={(event) =>
                        update("description", event.target.value)
                      }
                    />

                    <span className="field-counter">
                      {values.description.length} / 10000
                    </span>

                    {fieldError("description")}
                  </div>

                  <div className="form-field">
                    <label htmlFor="project-concept">
                      Architectural concept
                    </label>

                    <textarea
                      id="project-concept"
                      rows={9}
                      maxLength={30000}
                      value={values.concept}
                      onChange={(event) =>
                        update("concept", event.target.value)
                      }
                    />

                    <span className="field-counter">
                      {values.concept.length} / 30000
                    </span>

                    {fieldError("concept")}
                  </div>
                </div>
              </section>

              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <span className="technical-label">
                      04 / Visual narrative
                    </span>

                    <h2>Project gallery</h2>

                    <p className="muted-text">{gallery.length} / 50 images</p>
                  </div>

                  <button
                    type="button"
                    className="button button-outline"
                    disabled={gallery.length >= 50}
                    onClick={() => setPicker("gallery")}
                  >
                    <Plus size={16} />
                    Add image
                  </button>
                </div>

                {gallery.length === 0 ? (
                  <div className="empty-state">
                    <ImagePlus size={30} />
                    <h3>No gallery images</h3>
                    <p>
                      Add photographs, architectural details and spatial
                      studies.
                    </p>
                  </div>
                ) : (
                  <SortableList
                    items={gallery}
                    onReorder={(items) =>
                      update(
                        "galleryMediaIds",
                        items.map((item) => item.id),
                      )
                    }
                    renderItem={(item, index) => (
                      <div className="gallery-editor-row">
                        <div className="management-thumbnail">
                          {item.asset && (
                            <img
                              src={item.asset.thumbnailSrc ?? item.asset.src}
                              alt={item.asset.alt}
                            />
                          )}
                        </div>

                        <div className="management-project-title">
                          <strong>
                            {item.asset?.filename ?? "Unavailable image"}
                          </strong>

                          <span>FIG. {String(index + 1).padStart(2, "0")}</span>
                        </div>

                        <button
                          type="button"
                          className="icon-button danger-action"
                          aria-label={`Remove gallery image ${index + 1}`}
                          onClick={() =>
                            update(
                              "galleryMediaIds",
                              values.galleryMediaIds.filter(
                                (id) => id !== item.id,
                              ),
                            )
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  />
                )}

                {fieldError("galleryMediaIds")}
              </section>
            </div>

            <aside className="editor-side-column">
              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <span className="technical-label">Visibility</span>
                    <h2>Publication</h2>
                  </div>
                </div>

                <div className="editor-fields">
                  <div className="form-field">
                    <label htmlFor="publication-status">
                      Publication status
                    </label>

                    <select
                      id="publication-status"
                      value={values.publicationStatus}
                      onChange={(event) =>
                        update(
                          "publicationStatus",
                          event.target.value === "published"
                            ? "published"
                            : "draft",
                        )
                      }
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>

                  <label className="editor-checkbox">
                    <input
                      type="checkbox"
                      checked={values.featured}
                      onChange={(event) =>
                        update("featured", event.target.checked)
                      }
                    />

                    <span>
                      <strong>Featured project</strong>
                      <small>
                        Eligible for the homepage selected works section when
                        published.
                      </small>
                    </span>
                  </label>

                  <p className="muted-text">
                    Published projects require a cover image and description.
                  </p>

                  <button
                    type="submit"
                    className="button button-primary editor-save"
                    disabled={
                      save.isPending ||
                      categories.length === 0 ||
                      picker !== null
                    }
                  >
                    {save.isPending ? (
                      <LoaderCircle size={16} className="spinner" />
                    ) : (
                      <Save size={16} />
                    )}

                    {values.publicationStatus === "published"
                      ? "Save & publish"
                      : "Save draft"}
                  </button>

                  {hasErrors && (
                    <div className="error-message" role="alert">
                      {Object.entries(errors)
                        .filter(([, message]) => message)
                        .map(([key, message]) => (
                          <p key={key}>{message}</p>
                        ))}
                    </div>
                  )}

                  {save.isError && (
                    <p className="error-message" role="alert">
                      {save.error.message}
                    </p>
                  )}
                </div>
              </section>

              <section className="dashboard-panel">
                <div className="panel-heading">
                  <div>
                    <span className="technical-label">Primary asset</span>
                    <h2>Cover image</h2>
                  </div>
                </div>

                {cover ? (
                  <div className="editor-cover">
                    <img src={cover.src} alt={cover.alt} />

                    <button
                      type="button"
                      className="cover-remove"
                      aria-label="Remove cover image"
                      onClick={() => update("coverMediaId", null)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="editor-cover-placeholder">
                    <ImagePlus size={28} />
                    <span>No cover image selected</span>
                  </div>
                )}

                <button
                  type="button"
                  className="button button-outline editor-save"
                  onClick={() => setPicker("cover")}
                >
                  <ImagePlus size={16} />

                  {cover ? "Change cover" : "Select cover"}
                </button>

                {fieldError("coverMediaId")}
              </section>

              <section className="dashboard-panel">
                <span className="technical-label">Display order</span>

                <div className="form-field editor-position">
                  <label htmlFor="project-position">Position</label>

                  <input
                    id="project-position"
                    type="number"
                    min={0}
                    max={100000}
                    required
                    value={Number.isNaN(values.position) ? "" : values.position}
                    onChange={(event) =>
                      update("position", event.target.valueAsNumber)
                    }
                  />

                  {fieldError("position")}
                </div>

                <p className="muted-text">
                  You can also reorder projects directly from the portfolio
                  list.
                </p>
              </section>
            </aside>
          </div>

          {picker && (
            <MediaPicker
              title={
                picker === "cover" ? "Select cover image" : "Add gallery image"
              }
              selectedIds={
                picker === "cover"
                  ? values.coverMediaId
                    ? [values.coverMediaId]
                    : []
                  : values.galleryMediaIds
              }
              onSelect={selectMedia}
              onClose={() => setPicker(null)}
            />
          )}
        </fieldset>
      </form>
    </>
  );
}

export default function ProjectEditor() {
  const { id } = useParams<{ id: string }>();

  const project = useQuery({
    queryKey: ["projects", id],
    queryFn: () => api.projects.get(id!),
    enabled: Boolean(id),
  });

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: api.categories.list,
  });

  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: api.projects.list,
  });

  const media = useQuery({
    queryKey: ["media"],
    queryFn: api.media.list,
  });

  const error =
    project.error ?? categories.error ?? projects.error ?? media.error;

  if (error) {
    return (
      <div className="page-state">
        <h2>Unable to load project editor.</h2>
        <p className="error-message">{error.message}</p>

        <Link to="/projects" className="button button-outline">
          <ArrowLeft size={16} />
          Back to projects
        </Link>
      </div>
    );
  }

  if (
    (id && project.isPending) ||
    categories.isPending ||
    projects.isPending ||
    media.isPending
  ) {
    return (
      <div className="page-state" role="status">
        <LoaderCircle size={28} className="spinner" />

        <span className="technical-label">Loading project editor</span>
      </div>
    );
  }

  return (
    <ProjectForm
      key={id ?? "new"}
      project={project.data ?? null}
      categories={categories.data ?? []}
      projects={projects.data ?? []}
      media={media.data ?? []}
    />
  );
}
