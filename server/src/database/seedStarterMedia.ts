import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { DatabaseConnection } from "./client.js";
import { createMediaService } from "../services/media.service.js";

const bundledAssets = {
  "the-void": {
    path: "images/projects/the-void/cover.webp",
    alt: "Monumental concrete museum with a vast central opening",
  },
  "still-house": {
    path: "images/projects/still-house/cover.webp",
    alt: "Minimalist concrete residence in a rocky desert landscape",
  },
  fracture: {
    path: "images/projects/fracture/cover.webp",
    alt: "Angular concrete pavilion with intersecting structural planes",
  },
  "the-archive": {
    path: "images/projects/the-archive/cover.webp",
    alt: "Monumental concrete library with repeating columns and skylights",
  },
  "studio-model": {
    path: "images/studio/model.webp",
    alt: "Concrete architectural model in the MONOLITH studio",
  },
  philosophy: {
    path: "images/studio/philosophy.webp",
    alt: "Minimalist concrete interior shaped by light and shadow",
  },
} as const;

export type StarterAsset = keyof typeof bundledAssets;

type MediaIds = Record<StarterAsset, string>;

export async function seedStarterMedia(
  connection: DatabaseConnection,
  options: { publicPath?: string; storagePath?: string } = {},
): Promise<{ ids: MediaIds; imported: number }> {
  const publicPath =
    options.publicPath ??
    fileURLToPath(new URL("../../../public/", import.meta.url));
  const media = createMediaService(connection, options.storagePath);
  const assets = Object.keys(bundledAssets) as StarterAsset[];
  const ids = Object.fromEntries(
    assets.map((asset) => [asset, `starter-${asset}`]),
  ) as MediaIds;

  const pending = await Promise.all(
    assets.map(async (asset) => {
      if (media.getMedia(ids[asset])) return null;

      const { path, alt } = bundledAssets[asset];
      const buffer = await readFile(resolve(publicPath, path)).catch(
        (cause: unknown) => {
          throw new Error(
            `Cannot read the bundled MONOLITH image public/${path}.`,
            { cause },
          );
        },
      );

      return { id: ids[asset], filename: `${asset}.webp`, alt, buffer };
    }),
  );

  let imported = 0;
  for (const item of pending) {
    if (!item) continue;

    const result = await media.importMedia(
      item.id,
      item.buffer,
      item.filename,
      item.alt,
    );
    if (result.created) imported++;
  }

  return { ids, imported };
}
