import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores([
    "**/dist/**",
    "**/node_modules/**",
    "server/storage/**",
    "server/drizzle/**",
  ]),

  // Public website and future admin dashboard
  {
    files: ["src/**/*.{ts,tsx}", "admin/src/**/*.{ts,tsx}"],

    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],

    languageOptions: {
      globals: globals.browser,
    },
  },

  // Backend and development configuration
  {
    files: [
      "server/**/*.ts",
      "vite.config.ts",
      "admin/vite.config.ts",
      "scripts/**/*.{js,mjs,ts}",
      "eslint.config.js",
    ],

    extends: [js.configs.recommended, tseslint.configs.recommended],

    languageOptions: {
      globals: globals.node,
    },
  },
]);
