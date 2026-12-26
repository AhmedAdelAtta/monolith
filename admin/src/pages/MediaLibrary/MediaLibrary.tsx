import { useState } from "react";

import { useQuery } from "@tanstack/react-query";

import {
  Database,
  Grid2X2,
  Images,
  List,
  LoaderCircle,
  RefreshCw,
  Search,
  UploadCloud,
} from "lucide-react";

import { api } from "../../services/api";

import MediaUploader from "../../components/content/MediaUploader";
import MediaInspector from "../../components/content/MediaInspector";

type ViewMode = "grid" | "list";

type SortMode = "newest" | "oldest" | "name" | "largest" | "smallest";

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaLibrary() {
  const [search, setSearch] = useState("");

  const [view, setView] = useState<ViewMode>("grid");

  const [sort, setSort] = useState<SortMode>("newest");

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [uploaderOpen, setUploaderOpen] = useState(false);

  const media = useQuery({
    queryKey: ["media"],
    queryFn: api.media.list,
  });

  const assets = media.data ?? [];

  const selected = assets.find((asset) => asset.id === selectedId) ?? null;

  const totalBytes = assets.reduce(
    (total, asset) => total + asset.sizeBytes,
    0,
  );

  const missingAlt = assets.filter((asset) => !asset.alt.trim()).length;

  const filtered = assets
    .filter((asset) =>
      `${asset.filename} ${asset.alt} ${asset.mimeType}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => {
      switch (sort) {
        case "oldest":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

        case "name":
          return a.filename.localeCompare(b.filename);

        case "largest":
          return b.sizeBytes - a.sizeBytes;

        case "smallest":
          return a.sizeBytes - b.sizeBytes;

        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="technical-label">Workspace / Visual assets</span>

          <h1>
            Media library<span>.</span>
          </h1>

          <p className="muted-text">
            Manage architectural imagery and website assets.
          </p>
        </div>

        <button
          type="button"
          className="button button-primary"
          onClick={() => setUploaderOpen(true)}
        >
          <UploadCloud size={16} />
          Upload images
        </button>
      </div>

      <div className="media-metrics">
        <div className="metric-card">
          <div className="metric-top">
            <span>Total assets</span>
            <Images size={18} />
          </div>

          <strong className="metric-value">{assets.length}</strong>

          <span className="muted-text">Images in the library</span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span>Optimized image size</span>
            <Database size={18} />
          </div>

          <strong className="media-storage-value">
            {formatSize(totalBytes)}
          </strong>

          <span className="muted-text">
            Excluding thumbnails and database storage
          </span>
        </div>

        <div className="metric-card">
          <div className="metric-top">
            <span>Accessibility</span>
          </div>

          <strong className="metric-value">{missingAlt}</strong>

          <span className="muted-text">Images without alternative text</span>
        </div>
      </div>

      {uploaderOpen && <MediaUploader onClose={() => setUploaderOpen(false)} />}

      <div
        className={`media-library-layout ${selected ? "has-inspector" : ""}`}
      >
        <section className="dashboard-panel media-browser">
          <div className="content-toolbar">
            <div className="content-search">
              <Search size={16} />

              <input
                type="search"
                aria-label="Search media"
                placeholder="Search media..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              className="content-input"
              aria-label="Sort media"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortMode)}
            >
              <option value="newest">Newest first</option>

              <option value="oldest">Oldest first</option>

              <option value="name">Filename A–Z</option>

              <option value="largest">Largest first</option>

              <option value="smallest">Smallest first</option>
            </select>

            <div className="media-view-toggle">
              <button
                type="button"
                className={`icon-button ${view === "grid" ? "is-active" : ""}`}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
              >
                <Grid2X2 size={17} />
              </button>

              <button
                type="button"
                className={`icon-button ${view === "list" ? "is-active" : ""}`}
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <List size={18} />
              </button>
            </div>

            <button
              type="button"
              className="icon-button"
              aria-label="Refresh media library"
              disabled={media.isFetching}
              onClick={() => void media.refetch()}
            >
              <RefreshCw
                size={16}
                className={media.isFetching ? "spinner" : undefined}
              />
            </button>
          </div>

          <div className="content-list-summary">
            <span>
              {filtered.length} of {assets.length} assets
            </span>

            <span>Select an image to inspect</span>
          </div>

          {media.isPending && (
            <div className="empty-state">
              <LoaderCircle size={28} className="spinner" />

              <p>Loading media library...</p>
            </div>
          )}

          {media.isError && (
            <div className="empty-state">
              <p className="error-message">{media.error.message}</p>

              <button
                type="button"
                className="button button-outline"
                onClick={() => void media.refetch()}
              >
                Retry
              </button>
            </div>
          )}

          {media.isSuccess && filtered.length === 0 && (
            <div className="empty-state">
              <Images size={36} />

              <h3>
                {search ? "No matching images" : "Your media library is empty"}
              </h3>

              <p>
                {search
                  ? "Try a different search."
                  : "Upload architectural imagery to use across your website."}
              </p>

              {!search && (
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => setUploaderOpen(true)}
                >
                  <UploadCloud size={16} />
                  Upload images
                </button>
              )}
            </div>
          )}

          <div className={`media-collection media-collection--${view}`}>
            {filtered.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className={`media-asset-card ${
                  selectedId === asset.id ? "is-selected" : ""
                }`}
                aria-pressed={selectedId === asset.id}
                onClick={() => setSelectedId(asset.id)}
              >
                <div className="media-asset-image">
                  <img
                    src={asset.thumbnailSrc ?? asset.src}
                    alt={asset.alt}
                    loading="lazy"
                  />

                  {!asset.alt.trim() && (
                    <span className="media-alt-warning">No alt text</span>
                  )}
                </div>

                <div className="media-asset-info">
                  <strong title={asset.filename}>{asset.filename}</strong>

                  <div className="media-asset-meta">
                    <span>
                      {asset.width && asset.height
                        ? `${asset.width} × ${asset.height}`
                        : "Unknown size"}
                    </span>

                    <span>{formatSize(asset.sizeBytes)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {selected && (
          <MediaInspector
            key={selected.id}
            asset={selected}
            onClose={() => setSelectedId(null)}
            onDeleted={() => setSelectedId(null)}
          />
        )}
      </div>
    </>
  );
}
