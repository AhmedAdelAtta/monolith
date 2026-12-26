import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiTarget =
  process.env.MONOLITH_API_PROXY_TARGET ?? "http://127.0.0.1:3000";
const proxy = { "/api": apiTarget, "/media": apiTarget };

// https://vite.dev/config/
export default defineConfig({
  server: { proxy },
  preview: { proxy },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: "serve",
  },
  plugins: [react()],
});
