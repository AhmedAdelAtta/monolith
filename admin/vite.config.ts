import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    host: "localhost",
    port: 5174,
    strictPort: true,

    proxy: {
      "/api": {
        target: "http://127.0.0.1:3000",
      },

      "/media": {
        target: "http://127.0.0.1:3000",
      },
    },
  },

  preview: {
    host: "localhost",
    port: 4174,
    strictPort: true,
  },

  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
