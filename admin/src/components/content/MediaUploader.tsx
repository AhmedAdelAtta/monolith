import { useRef, useState } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  LoaderCircle,
  UploadCloud,
  X,
} from "lucide-react";

import { api } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

import type { MediaAsset } from "../../types/api";

type UploadStatus = "pending" | "uploading" | "complete" | "error";

interface UploadItem {
  id: string;
  file: File;
  status: UploadStatus;
  error?: string;
}

interface MediaUploaderProps {
  onClose: () => void;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export default function MediaUploader({ onClose }: MediaUploaderProps) {
  const auth = useAuth();
  const queryClient = useQueryClient();

  const inputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);

  function updateItem(id: string, changes: Partial<UploadItem>) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    );
  }

  function addFiles(files: File[]) {
    const additions = files.map((file): UploadItem => {
      const item: UploadItem = {
        id: crypto.randomUUID(),
        file,
        status: "pending",
      };

      if (
        !ACCEPTED_TYPES.includes(file.type) &&
        !/\.(jpe?g|png|webp|avif)$/i.test(file.name)
      ) {
        item.status = "error";
        item.error = "Unsupported image format.";
      } else if (file.size > MAX_FILE_SIZE) {
        item.status = "error";
        item.error = "Image exceeds 20 MB.";
      } else if (file.size === 0) {
        item.status = "error";
        item.error = "The selected file is empty.";
      }

      return item;
    });

    setItems((current) => [...current, ...additions]);
  }

  const upload = useMutation({
    mutationFn: async (queue: UploadItem[]) => {
      if (!auth.session) {
        throw new Error("Your session has expired.");
      }

      const csrfToken = auth.session.csrfToken;

      for (const item of queue) {
        updateItem(item.id, {
          status: "uploading",
          error: undefined,
        });

        try {
          const asset = await api.media.upload(item.file, "", csrfToken);

          queryClient.setQueryData<MediaAsset[]>(["media"], (current) => [
            asset,
            ...(current ?? []).filter((existing) => existing.id !== asset.id),
          ]);

          updateItem(item.id, {
            status: "complete",
          });
        } catch (error) {
          updateItem(item.id, {
            status: "error",
            error: error instanceof Error ? error.message : "Upload failed.",
          });
        }
      }
    },

    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["media"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),
      ]);
    },
  });

  const pending = items.filter((item) => item.status === "pending");

  const completed = items.filter((item) => item.status === "complete").length;

  const failed = items.filter((item) => item.status === "error").length;

  const uploading = upload.isPending;

  return (
    <section
      className="dashboard-panel media-uploader"
      aria-label="Upload images"
    >
      <div className="panel-heading">
        <div>
          <span className="technical-label">Asset ingestion</span>

          <h2>Upload images</h2>

          <p className="muted-text">
            Images are optimized automatically by MONOLITH.
          </p>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Close uploader"
          disabled={uploading}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      <div
        className={`media-dropzone ${dragging ? "is-dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();

          if (!uploading) {
            setDragging(true);
          }
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);

          if (!uploading) {
            addFiles(Array.from(event.dataTransfer.files));
          }
        }}
      >
        <UploadCloud size={34} />

        <h3>Drop your images here</h3>

        <p>JPEG, PNG, WebP or AVIF. Maximum 20 MB per file.</p>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          hidden
          disabled={uploading}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));

            event.target.value = "";
          }}
        />

        <button
          type="button"
          className="button button-outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          Browse files
        </button>
      </div>

      {items.length > 0 && (
        <div className="upload-queue">
          <div className="content-list-summary">
            <span>{items.length} files selected</span>

            <span>
              {completed} uploaded / {failed} failed
            </span>
          </div>

          {items.map((item) => (
            <div key={item.id} className="upload-queue-item">
              <FileImage size={20} />

              <div className="upload-file-info">
                <strong>{item.file.name}</strong>

                <span>{(item.file.size / (1024 * 1024)).toFixed(2)} MB</span>

                {item.error && (
                  <span className="field-error">{item.error}</span>
                )}
              </div>

              <div className="upload-item-status">
                {item.status === "uploading" && (
                  <LoaderCircle size={18} className="spinner" />
                )}

                {item.status === "complete" && (
                  <CheckCircle2 size={18} className="media-success" />
                )}

                {item.status === "error" && (
                  <AlertCircle size={18} className="media-failure" />
                )}

                <span>{item.status}</span>
              </div>

              <button
                type="button"
                className="icon-button"
                aria-label={`Remove ${item.file.name} from queue`}
                disabled={uploading}
                onClick={() =>
                  setItems((current) =>
                    current.filter((entry) => entry.id !== item.id),
                  )
                }
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {upload.isError && (
        <p className="error-message" role="alert">
          {upload.error.message}
        </p>
      )}

      <div className="upload-footer" aria-live="polite">
        <span className="muted-text">
          {uploading
            ? "Uploading and optimizing images..."
            : `${pending.length} images ready to upload`}
        </span>

        <button
          type="button"
          className="button button-primary"
          disabled={uploading || pending.length === 0}
          onClick={() => upload.mutate(pending)}
        >
          {uploading ? (
            <LoaderCircle size={16} className="spinner" />
          ) : (
            <UploadCloud size={16} />
          )}

          {uploading ? "Uploading..." : `Upload ${pending.length} images`}
        </button>
      </div>
    </section>
  );
}
