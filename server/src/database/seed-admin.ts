import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { env } from "../config/env.js";
import { createDatabase } from "./client.js";
import { administrators } from "./schema.js";

import { DEMO_EMAIL, DEMO_PASSWORD, hashPassword } from "../auth/password.js";

async function seedAdministrator() {
  const connection = createDatabase();

  try {
    let email = DEMO_EMAIL;
    let password = DEMO_PASSWORD;
    let name = "MONOLITH Administrator";

    if (env.isProduction) {
      const configuration = z
        .object({
          email: z
            .string()
            .trim()
            .email()
            .max(254)
            .transform((value) => value.toLowerCase()),

          password: z.string().min(16).max(128),

          name: z.string().trim().min(1).max(100),
        })
        .safeParse({
          email: process.env.ADMIN_EMAIL,
          password: process.env.ADMIN_PASSWORD,
          name: process.env.ADMIN_NAME ?? "MONOLITH Administrator",
        });

      if (!configuration.success) {
        throw new Error(
          "Production administrator requires valid ADMIN_EMAIL and ADMIN_PASSWORD environment variables.",
        );
      }

      email = configuration.data.email;
      password = configuration.data.password;
      name = configuration.data.name;

      if (email === DEMO_EMAIL || password === DEMO_PASSWORD) {
        throw new Error(
          "Demonstration credentials are forbidden in production.",
        );
      }
    }

    const existing = connection.db
      .select({
        id: administrators.id,
      })
      .from(administrators)
      .where(eq(administrators.email, email))
      .get();

    if (existing) {
      console.log(
        "[MONOLITH] Administrator already exists. Existing credentials preserved.",
      );

      return;
    }

    const now = new Date();

    connection.db
      .insert(administrators)
      .values({
        id: randomUUID(),
        email,
        name,
        passwordHash: await hashPassword(password),
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .run();

    console.log("[MONOLITH] Administrator initialized.");

    if (!env.isProduction) {
      console.log(`[MONOLITH] Demo email: ${email}`);

      console.log(`[MONOLITH] Demo password: ${password}`);
    }
  } finally {
    connection.close();
  }
}

seedAdministrator().catch((error) => {
  console.error("[MONOLITH] Administrator setup failed.", error);

  process.exitCode = 1;
});
