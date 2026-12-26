import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { api } from "../../services/api";
import type { MediaAsset, SiteSection } from "../../types/api";
import { emptyObject, emptyValue, fieldLabel, siteFields } from "./siteFields";
import type { Field, FieldValue } from "./siteFields";

import "./SiteEditor.css";

interface FieldProps {
  field: Field;
  label: string;
  value: unknown;
  onChange: (next: FieldValue) => void;
  assets: readonly MediaAsset[];
}

function readObject(value: unknown): Record<string, FieldValue> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, FieldValue>)
    : {};
}

function FieldEditor({ field, label, value, onChange, assets }: FieldProps) {
  if (field.kind === "object") {
    const fields = readObject(value);

    return (
      <fieldset className="site-editor-group">
        <legend>{label}</legend>
        {field.optional && value == null ? (
          <button
            type="button"
            className="button button-outline"
            onClick={() => onChange(emptyObject(field))}
          >
            Add {label.toLowerCase()}
          </button>
        ) : (
          <>
            {Object.entries(field.fields).map(([key, child]) => (
              <FieldEditor
                key={key}
                field={child}
                label={fieldLabel(key)}
                value={fields[key]}
                onChange={(next) => onChange({ ...fields, [key]: next })}
                assets={assets}
              />
            ))}
            {field.optional && (
              <button
                type="button"
                className="button button-outline"
                onClick={() => onChange(null)}
              >
                Remove {label.toLowerCase()}
              </button>
            )}
          </>
        )}
      </fieldset>
    );
  }

  if (field.kind === "list") {
    const items = Array.isArray(value) ? (value as FieldValue[]) : [];
    const move = (index: number, offset: number) => {
      const reordered = [...items];
      const next = index + offset;
      [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
      onChange(reordered);
    };

    return (
      <fieldset className="site-editor-group">
        <legend>{label}</legend>
        {items.map((item, index) => (
          <div className="site-editor-item" key={index}>
            <FieldEditor
              field={field.item}
              label={`Item ${index + 1}`}
              value={item}
              onChange={(next) =>
                onChange(
                  items.map((entry, position) =>
                    position === index ? next : entry,
                  ),
                )
              }
              assets={assets}
            />
            <div className="site-editor-actions">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                Move up
              </button>
              <button
                type="button"
                disabled={index === items.length - 1}
                onClick={() => move(index, 1)}
              >
                Move down
              </button>
              <button
                type="button"
                disabled={items.length <= (field.min ?? 0)}
                onClick={() =>
                  onChange(items.filter((_, position) => position !== index))
                }
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="button button-outline"
          disabled={items.length >= field.max}
          onClick={() => onChange([...items, emptyValue(field.item)])}
        >
          Add item
        </button>
      </fieldset>
    );
  }

  if (field.kind === "boolean") {
    return (
      <label className="site-editor-check">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
        />
        {label}
      </label>
    );
  }

  const textValue = typeof value === "string" ? value : "";

  if (field.kind === "media") {
    const current = assets.find((asset) => asset.id === textValue);

    return (
      <div className="site-editor-media">
        {current && (
          <img
            src={current.thumbnailSrc || current.src}
            alt={current.alt}
            width="64"
            height="64"
          />
        )}
        <label className="site-editor-field">
          {label}
          <select
            value={textValue}
            onChange={(event) => onChange(event.target.value || null)}
          >
            <option value="">No image</option>
            {textValue && !current && (
              <option value={textValue}>Current image</option>
            )}
            {assets.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.alt || asset.filename}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }

  if (field.kind === "textarea") {
    return (
      <label className="site-editor-field">
        {label}
        <textarea
          value={textValue}
          maxLength={field.max}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }

  if (field.kind === "text" || field.kind === "email") {
    return (
      <label className="site-editor-field">
        {label}
        <input
          type={field.kind}
          value={textValue}
          maxLength={field.max}
          required={field.required}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }

  return null;
}

function SectionForm({ section }: { section: SiteSection }) {
  const { title, form } = siteFields[section];
  const { session } = useAuth();
  const client = useQueryClient();
  const queryKey = ["site", "document", section] as const;
  const document = useQuery({ queryKey, queryFn: () => api.site.get(section) });
  const media = useQuery({
    queryKey: ["site-editor-media"],
    queryFn: () => api.media.list(),
  });
  const [draft, setDraft] = useState<Record<string, FieldValue> | null>(null);
  const [saved, setSaved] = useState(false);
  const initial = document.data
    ? readObject(document.data.content)
    : emptyObject(form);

  const save = useMutation({
    mutationFn: (content: Record<string, FieldValue>) => {
      if (!session) throw new Error("Sign in again to save website content.");
      return api.site.update(section, content, session.csrfToken);
    },
    onSuccess: (updated) => {
      client.setQueryData(queryKey, updated);
      void client.invalidateQueries({ queryKey: ["site", "sections"] });
      setDraft(null);
      setSaved(true);
    },
  });

  const dirty = draft !== null;

  useEffect(() => {
    if (!dirty) return;

    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;

    setSaved(false);
    save.mutate(draft ?? initial);
  }

  return (
    <section className="site-editor">
      <div className="page-heading">
        <div>
          <h1>
            {title}
            <span>.</span>
          </h1>
        </div>
      </div>

      {document.isPending && <p role="status">Loading website content…</p>}
      {document.isError && (
        <div role="alert">
          <p>{document.error.message}</p>
          <button
            type="button"
            className="button button-outline"
            onClick={() => void document.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {document.isSuccess && (
        <form onSubmit={submit}>
          {document.data === null && (
            <p className="muted-text">This section has no saved content yet.</p>
          )}
          {media.isError ? (
            <p role="alert">
              Images could not be loaded.{" "}
              <button type="button" onClick={() => void media.refetch()}>
                Retry images
              </button>
            </p>
          ) : (
            media.isSuccess &&
            media.data.length === 0 && (
              <p className="muted-text">
                To select an image, upload it in the{" "}
                <Link to="/media">Media Library</Link>.
              </p>
            )
          )}

          <fieldset disabled={save.isPending} className="site-editor-form">
            {Object.entries(form.fields).map(([key, child]) => (
              <FieldEditor
                key={key}
                field={child}
                label={fieldLabel(key)}
                value={(draft ?? initial)[key]}
                onChange={(next) => {
                  setSaved(false);
                  setDraft((previous) => ({
                    ...(previous ?? initial),
                    [key]: next,
                  }));
                }}
                assets={media.data ?? []}
              />
            ))}
            <div className="site-editor-actions">
              <button
                type="submit"
                className="button button-primary"
                disabled={!dirty}
              >
                {save.isPending ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                className="button button-outline"
                disabled={!dirty}
                onClick={() => {
                  setDraft(null);
                  save.reset();
                }}
              >
                Discard changes
              </button>
            </div>
          </fieldset>
          {save.isError && <p role="alert">{save.error.message}</p>}
          {saved && <p role="status">Changes saved.</p>}
        </form>
      )}
    </section>
  );
}

export default function SiteEditor({ section }: { section: SiteSection }) {
  return <SectionForm key={section} section={section} />;
}
