import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  appType: "spa",

  server: {
    host: "localhost",
    port: 5174,
    strictPort: true,

    proxy: {
      "^/api/": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
      },

      "^/media/[^/]+\\.webp$": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
      },
    },
  },

  preview: {
    host: "localhost",
    port: 4174,
    strictPort: true,

    proxy: {
      "^/api/": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
      },

      "^/media/[^/]+\\.webp$": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
      },
    },
  },

  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
