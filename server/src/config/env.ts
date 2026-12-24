import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  HOST: z.string().default("127.0.0.1"),

  DATABASE_PATH: z.string().optional(),

  MEDIA_PATH: z.string().optional(),

  CORS_ORIGINS: z.string().optional(),
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(`Invalid environment configuration: ${result.error.message}`);
}

const values = result.data;

const serverRoot = fileURLToPath(new URL("../../", import.meta.url));

const storageRoot = resolve(serverRoot, "storage");

const defaultOrigins =
  values.NODE_ENV === "production"
    ? ""
    : [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
      ].join(",");

export const env = {
  nodeEnv: values.NODE_ENV,
  isProduction: values.NODE_ENV === "production",

  port: values.PORT,
  host: values.HOST,

  serverRoot,
  storageRoot,

  databasePath: values.DATABASE_PATH
    ? resolve(values.DATABASE_PATH)
    : resolve(storageRoot, "database", "monolith.sqlite"),

  mediaPath: values.MEDIA_PATH
    ? resolve(values.MEDIA_PATH)
    : resolve(storageRoot, "media"),

  migrationsPath: resolve(serverRoot, "drizzle"),

  corsOrigins: (values.CORS_ORIGINS ?? defaultOrigins)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
};
