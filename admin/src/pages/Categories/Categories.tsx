import { useState } from "react";
import type { FormEvent } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Tags,
  Trash2,
  X,
} from "lucide-react";

import { api } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

import SortableList from "../../components/content/SortableList";

import type { Category, CategoryInput } from "../../types/api";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function Categories() {
  const auth = useAuth();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState<Category | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: api.categories.list,
  });

  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: api.projects.list,
  });

  const items = categories.data ?? [];

  const save = useMutation({
    mutationFn: (input: CategoryInput) =>
      editing
        ? api.categories.update(
            editing.id,
            input,
            auth.session?.csrfToken ?? "",
          )
        : api.categories.create(input, auth.session?.csrfToken ?? ""),

    onSuccess: async () => {
      setFormOpen(false);
      setEditing(null);

      await queryClient.invalidateQueries();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      api.categories.remove(id, auth.session?.csrfToken ?? ""),

    onSuccess: async () => {
      await queryClient.invalidateQueries();
    },
  });

  const reorder = useMutation({
    mutationFn: (ordered: Category[]) =>
      api.categories.reorder(
        ordered.map((item, position) => ({
          id: item.id,
          position,
        })),
        auth.session?.csrfToken ?? "",
      ),

    onSuccess: async (ordered) => {
      queryClient.setQueryData(["categories"], ordered);

      await queryClient.invalidateQueries();
    },
  });

  const busy = save.isPending || remove.isPending || reorder.isPending;

  const error =
    categories.error ?? projects.error ?? remove.error ?? reorder.error;

  function openForm(category: Category | null) {
    save.reset();
    setEditing(category);
    setName(category?.name ?? "");
    setSlug(category?.slug ?? "");
    setFormOpen(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const position =
      editing?.position ??
      Math.max(-1, ...items.map((item) => item.position)) + 1;

    save.mutate({
      name: name.trim(),
      slug: slug.trim(),
      position,
    });
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="technical-label">Portfolio / Taxonomy</span>

          <h1>
            Categories<span>.</span>
          </h1>

          <p className="muted-text">
            Organize projects into architectural disciplines.
          </p>
        </div>

        <button
          type="button"
          className="button button-primary"
          disabled={busy}
          onClick={() => openForm(null)}
        >
          <Plus size={16} />
          New category
        </button>
      </div>

      {formOpen && (
        <section className="dashboard-panel category-form-panel">
          <div className="panel-heading">
            <h2>{editing ? "Edit category" : "New category"}</h2>

            <button
              type="button"
              className="icon-button"
              aria-label="Close category form"
              disabled={save.isPending}
              onClick={() => setFormOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          <form className="category-form" onSubmit={submit}>
            <div className="form-field">
              <label htmlFor="category-name">Name</label>

              <input
                id="category-name"
                value={name}
                required
                maxLength={100}
                disabled={save.isPending}
                placeholder="e.g. Cultural"
                onChange={(event) => {
                  const value = event.target.value;

                  setName(value);

                  if (!editing) {
                    setSlug(slugify(value));
                  }
                }}
              />
            </div>

            <div className="form-field">
              <label htmlFor="category-slug">Slug</label>

              <input
                id="category-slug"
                value={slug}
                required
                maxLength={150}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                disabled={save.isPending}
                placeholder="e.g. cultural"
                onChange={(event) => setSlug(event.target.value)}
              />
            </div>

            <button
              type="submit"
              className="button button-primary"
              disabled={save.isPending}
            >
              {save.isPending ? (
                <LoaderCircle size={16} className="spinner" />
              ) : (
                <Save size={16} />
              )}
              Save category
            </button>
          </form>

          {save.isError && (
            <p className="error-message" role="alert">
              {save.error.message}
            </p>
          )}
        </section>
      )}

      <section className="dashboard-panel">
        <div className="content-list-summary">
          <span>{items.length} categories</span>
          <span>Drag to change display order</span>
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error.message}
          </p>
        )}

        {categories.isPending ? (
          <div className="empty-state">
            <LoaderCircle size={24} className="spinner" />
            <p>Loading categories...</p>
          </div>
        ) : !categories.isError && items.length === 0 ? (
          <div className="empty-state">
            <Tags size={32} />
            <h3>No categories yet</h3>
            <p>Create a category before adding projects.</p>

            <button
              type="button"
              className="button button-primary"
              onClick={() => openForm(null)}
            >
              <Plus size={16} />
              Create category
            </button>
          </div>
        ) : (
          <SortableList
            items={items}
            disabled={busy || formOpen}
            onReorder={(ordered) => reorder.mutate(ordered)}
            renderItem={(item) => {
              const count = (projects.data ?? []).filter(
                (project) => project.categoryId === item.id,
              ).length;

              return (
                <div className="management-category-row">
                  <div className="category-icon">
                    <Tags size={20} />
                  </div>

                  <div className="management-project-title">
                    <strong>{item.name}</strong>
                    <span>/{item.slug}</span>
                  </div>

                  <span className="muted-text">
                    {projects.isSuccess ? `${count} projects` : "—"}
                  </span>

                  <div className="management-actions">
                    <button
                      type="button"
                      className="icon-button"
                      title="Edit category"
                      aria-label={`Edit ${item.name}`}
                      disabled={busy}
                      onClick={() => openForm(item)}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      className="icon-button danger-action"
                      title={
                        count > 0
                          ? "Reassign projects before deleting"
                          : "Delete category"
                      }
                      aria-label={`Delete ${item.name}`}
                      disabled={busy || count > 0 || !projects.isSuccess}
                      onClick={() => {
                        if (window.confirm(`Delete category "${item.name}"?`)) {
                          remove.mutate(item.id);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            }}
          />
        )}
      </section>
    </>
  );
}
