import { useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Check, ImagePlus, LoaderCircle, Upload, X } from "lucide-react";

import { api } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

import type { MediaAsset } from "../../types/api";

interface MediaPickerProps {
  title: string;
  selectedIds: string[];
  onSelect: (asset: MediaAsset) => void;
  onClose: () => void;
}

export default function MediaPicker({
  title,
  selectedIds,
  onSelect,
  onClose,
}: MediaPickerProps) {
  const auth = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");

  const media = useQuery({
    queryKey: ["media"],
    queryFn: api.media.list,
  });

  const upload = useMutation({
    mutationFn: async () => {
      if (!file || !auth.session) {
        throw new Error("Select an image first.");
      }

      if (file.size > 20 * 1024 * 1024) {
        throw new Error("Images cannot exceed 20 MB.");
      }

      return api.media.upload(file, alt, auth.session.csrfToken);
    },

    onSuccess: async (asset) => {
      queryClient.setQueryData<MediaAsset[]>(["media"], (current) => [
        asset,
        ...(current ?? []).filter((item) => item.id !== asset.id),
      ]);

      await queryClient.invalidateQueries({
        queryKey: ["media"],
      });

      onSelect(asset);
    },
  });

  const assets = (media.data ?? []).filter((asset) =>
    `${asset.filename} ${asset.alt}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="media-picker">
      <div className="panel-heading">
        <div>
          <span className="technical-label">Asset selection</span>
          <h2>{title}</h2>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Close media picker"
          disabled={upload.isPending}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      <div className="media-upload-panel">
        <div className="form-field">
          <label htmlFor="picker-file">Upload a new image</label>

          <input
            id="picker-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={upload.isPending}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              upload.reset();
            }}
          />
        </div>

        <div className="form-field">
          <label htmlFor="picker-alt">Alternative text</label>

          <input
            id="picker-alt"
            value={alt}
            maxLength={500}
            disabled={upload.isPending}
            placeholder="Describe the image"
            onChange={(event) => setAlt(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="button button-primary"
          disabled={!file || upload.isPending}
          onClick={() => upload.mutate()}
        >
          {upload.isPending ? (
            <LoaderCircle size={16} className="spinner" />
          ) : (
            <Upload size={16} />
          )}
          Upload & select
        </button>
      </div>

      {upload.isError && (
        <p className="error-message" role="alert">
          {upload.error.message}
        </p>
      )}

      <input
        className="content-input"
        type="search"
        aria-label="Search media"
        placeholder="Search existing images..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {media.isPending && <p className="muted-text">Loading media...</p>}

      {media.isError && (
        <p className="error-message" role="alert">
          {media.error.message}
        </p>
      )}

      {!media.isPending && !media.isError && assets.length === 0 && (
        <div className="empty-state">
          <ImagePlus size={30} />
          <h3>No matching images</h3>
          <p>Upload an image or change your search.</p>
        </div>
      )}

      <div className="media-picker-grid">
        {assets.map((asset) => {
          const selected = selectedIds.includes(asset.id);

          return (
            <button
              key={asset.id}
              type="button"
              className={`media-picker-item ${selected ? "is-selected" : ""}`}
              disabled={selected || upload.isPending}
              onClick={() => onSelect(asset)}
            >
              <div className="media-picker-image">
                <img
                  src={asset.thumbnailSrc ?? asset.src}
                  alt={asset.alt}
                  loading="lazy"
                />

                {selected && (
                  <span className="media-selected-icon">
                    <Check size={16} />
                  </span>
                )}
              </div>

              <span title={asset.filename}>{asset.filename}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
