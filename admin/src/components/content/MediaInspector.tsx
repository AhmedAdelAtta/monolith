import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  LoaderCircle,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import { api } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

import type { MediaAsset, SiteSection } from "../../types/api";

interface MediaInspectorProps {
  asset: MediaAsset;
  onClose: () => void;
  onDeleted: () => void;
}

const SECTION_ROUTES: Record<SiteSection, string> = {
  homepage: "/content/homepage",
  studio: "/content/studio",
  contact: "/content/contact",
  branding: "/settings/branding",
  navigation: "/settings/navigation",
  footer: "/settings/footer",
  seo: "/settings/seo",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaInspector({
  asset,
  onClose,
  onDeleted,
}: MediaInspectorProps) {
  const auth = useAuth();
  const queryClient = useQueryClient();

  const replacementRef = useRef<HTMLInputElement>(null);

  const [alt, setAlt] = useState(asset.alt);
  const [notice, setNotice] = useState("");
  const [localError, setLocalError] = useState("");

  const [replacement, setReplacement] = useState<File | null>(null);

  const usage = useQuery({
    queryKey: ["media", asset.id, "usage"],
    queryFn: () => api.media.usage(asset.id),
    staleTime: 0,
  });

  async function refreshContent() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["media"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["projects"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["site"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      }),
    ]);
  }

  function updateCachedAsset(updated: MediaAsset) {
    queryClient.setQueryData<MediaAsset[]>(["media"], (current) =>
      (current ?? []).map((item) => (item.id === updated.id ? updated : item)),
    );

    queryClient.setQueryData(["media", updated.id], updated);
  }

  const save = useMutation({
    mutationFn: () =>
      api.media.update(asset.id, alt.trim(), auth.session?.csrfToken ?? ""),

    onSuccess: async (updated) => {
      updateCachedAsset(updated);
      setAlt(updated.alt);
      setNotice("Alternative text saved.");

      await refreshContent();
    },
  });

  const replace = useMutation({
    mutationFn: async () => {
      if (!replacement) {
        throw new Error("Select a replacement image first.");
      }

      if (replacement.size > 20 * 1024 * 1024) {
        throw new Error("Images cannot exceed 20 MB.");
      }

      return api.media.replace(
        asset.id,
        replacement,
        auth.session?.csrfToken ?? "",
        alt.trim(),
      );
    },

    onSuccess: async (updated) => {
      updateCachedAsset(updated);
      setAlt(updated.alt);
      setReplacement(null);
      setNotice("Image replaced. Existing references preserved.");

      if (replacementRef.current) {
        replacementRef.current.value = "";
      }

      await refreshContent();
    },
  });

  const remove = useMutation({
    mutationFn: () => api.media.remove(asset.id, auth.session?.csrfToken ?? ""),

    onSuccess: async () => {
      queryClient.setQueryData<MediaAsset[]>(["media"], (current) =>
        (current ?? []).filter((item) => item.id !== asset.id),
      );

      onDeleted();

      await refreshContent();
    },
  });

  const busy = save.isPending || replace.isPending || remove.isPending;

  const error = save.error ?? replace.error ?? remove.error;

  const canDelete =
    usage.isSuccess && !usage.isFetching && !usage.data.inUse && !busy;

  const absoluteUrl = new URL(asset.src, window.location.origin).href;

  async function copyUrl() {
    setLocalError("");

    try {
      await navigator.clipboard.writeText(absoluteUrl);

      setNotice("Media URL copied.");
    } catch {
      setLocalError("Clipboard unavailable. Copy the URL manually.");
    }
  }

  function deleteAsset() {
    if (!canDelete) {
      return;
    }

    if (
      window.confirm(
        `Permanently delete "${asset.filename}"? This action cannot be undone.`,
      )
    ) {
      setNotice("");
      remove.mutate();
    }
  }

  return (
    <aside
      className="dashboard-panel media-inspector"
      aria-label="Media asset inspector"
    >
      <div className="panel-heading">
        <div>
          <span className="technical-label">Asset inspector</span>

          <h2>Image details</h2>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Close asset inspector"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      <div className="inspector-preview">
        <img src={asset.src} alt={asset.alt} />
      </div>

      <h3 className="inspector-filename">{asset.filename}</h3>

      <dl className="media-metadata">
        <div>
          <dt>Dimensions</dt>

          <dd>
            {asset.width && asset.height
              ? `${asset.width} × ${asset.height} px`
              : "Unknown"}
          </dd>
        </div>

        <div>
          <dt>File size</dt>
          <dd>{formatBytes(asset.sizeBytes)}</dd>
        </div>

        <div>
          <dt>Format</dt>
          <dd>{asset.mimeType}</dd>
        </div>

        <div>
          <dt>Uploaded</dt>

          <dd>{new Date(asset.createdAt).toLocaleDateString()}</dd>
        </div>

        <div>
          <dt>Last updated</dt>

          <dd>{new Date(asset.updatedAt).toLocaleDateString()}</dd>
        </div>
      </dl>

      <div className="inspector-section">
        <h3>Alternative text</h3>

        <div className="form-field">
          <label htmlFor="media-alt">Image description</label>

          <textarea
            id="media-alt"
            rows={4}
            maxLength={500}
            value={alt}
            disabled={busy}
            placeholder="Describe the image for accessibility."
            onChange={(event) => {
              setAlt(event.target.value);
              setNotice("");
            }}
          />

          <span className="field-counter">{alt.length} / 500</span>
        </div>

        <button
          type="button"
          className="button button-primary editor-save"
          disabled={busy || alt.trim() === asset.alt}
          onClick={() => {
            setNotice("");
            save.mutate();
          }}
        >
          {save.isPending ? (
            <LoaderCircle size={16} className="spinner" />
          ) : (
            <Save size={16} />
          )}
          Save alternative text
        </button>
      </div>

      <div className="inspector-section">
        <h3>Media URL</h3>

        <input
          className="content-input media-url-input"
          aria-label="Media URL"
          value={absoluteUrl}
          readOnly
          onFocus={(event) => event.target.select()}
        />

        <div className="inspector-actions">
          <button
            type="button"
            className="button button-outline"
            onClick={() => void copyUrl()}
          >
            <Copy size={14} />
            Copy URL
          </button>

          <a
            className="button button-outline"
            href={asset.src}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={14} />
            Open image
          </a>
        </div>
      </div>

      <div className="inspector-section">
        <div className="usage-heading">
          <h3>Asset usage</h3>

          <button
            type="button"
            className="icon-button"
            aria-label="Refresh asset usage"
            disabled={usage.isFetching || busy}
            onClick={() => void usage.refetch()}
          >
            <RefreshCw
              size={14}
              className={usage.isFetching ? "spinner" : undefined}
            />
          </button>
        </div>

        {usage.isPending && (
          <p className="muted-text">Checking references...</p>
        )}

        {usage.isError && (
          <p className="error-message">{usage.error.message}</p>
        )}

        {usage.isSuccess && (
          <>
            <div
              className={`usage-status ${
                usage.data.inUse ? "is-used" : "is-unused"
              }`}
            >
              {usage.data.inUse ? (
                <Link2 size={16} />
              ) : (
                <ShieldCheck size={16} />
              )}

              <span>
                {usage.data.inUse
                  ? "Referenced by website content"
                  : "No content references found"}
              </span>
            </div>

            <div className="usage-references">
              {usage.data.coverProjects.map((project) => (
                <Link
                  key={`cover-${project.id}`}
                  to={`/projects/${project.id}/edit`}
                  className="usage-reference"
                >
                  <strong>{project.title}</strong>
                  <span>Project cover</span>
                </Link>
              ))}

              {usage.data.galleryProjects.map((project) => (
                <Link
                  key={`gallery-${project.id}`}
                  to={`/projects/${project.id}/edit`}
                  className="usage-reference"
                >
                  <strong>{project.title}</strong>
                  <span>Project gallery</span>
                </Link>
              ))}

              {usage.data.websiteSections.map((section) => (
                <Link
                  key={section}
                  to={SECTION_ROUTES[section]}
                  className="usage-reference"
                >
                  <strong>{section}</strong>
                  <span>Website content</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="inspector-section">
        <h3>Replace image</h3>

        <p className="muted-text">
          Replace the image file while preserving its asset ID and all existing
          content references.
        </p>

        <input
          ref={replacementRef}
          type="file"
          className="replacement-input"
          aria-label="Choose replacement image"
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={busy}
          onChange={(event) => {
            setReplacement(event.target.files?.[0] ?? null);

            setNotice("");
            replace.reset();
          }}
        />

        <button
          type="button"
          className="button button-outline editor-save"
          disabled={!replacement || busy}
          onClick={() => {
            if (
              window.confirm(
                "Replace this image everywhere it is referenced? The previous image file will be removed.",
              )
            ) {
              setNotice("");
              replace.mutate();
            }
          }}
        >
          {replace.isPending ? (
            <LoaderCircle size={16} className="spinner" />
          ) : (
            <RefreshCw size={16} />
          )}
          Replace image
        </button>
      </div>

      <div className="inspector-section">
        <h3>Delete asset</h3>

        <p className="muted-text">
          {usage.data?.inUse
            ? "Remove all content references before deleting this image."
            : "Deleting an asset permanently removes its stored image files."}
        </p>

        <button
          type="button"
          className="button media-delete-button"
          disabled={!canDelete}
          onClick={deleteAsset}
        >
          {remove.isPending ? (
            <LoaderCircle size={16} className="spinner" />
          ) : (
            <Trash2 size={16} />
          )}
          Delete permanently
        </button>
      </div>

      {(error || localError) && (
        <p className="error-message" role="alert">
          {localError || error?.message}
        </p>
      )}

      {notice && (
        <div className="media-notice" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
    </aside>
  );
}
