import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { createDatabase } from "./database/client.js";

const connection = createDatabase();

try {
  connection.sqlite.prepare("SELECT key FROM site_settings LIMIT 1").all();
} catch {
  console.error(
    "[MONOLITH] Database is not initialized. Run npm run setup first.",
  );

  connection.close();
  process.exit(1);
}

const app = createApp(connection);

const server = app.listen(env.port, env.host, () => {
  console.log("");
  console.log("MONOLITH / CONTENT API");
  console.log("----------------------");
  console.log(`Environment: ${env.nodeEnv}`);
  console.log(`API: http://${env.host}:${env.port}/api/v1`);
  console.log(`Health: http://${env.host}:${env.port}/api/v1/health`);
  console.log("");
});

let shuttingDown = false;

function shutdown(signal: string) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`[MONOLITH] Received ${signal}. Shutting down...`);

  const timeout = setTimeout(() => {
    console.error("[MONOLITH] Shutdown timed out.");

    process.exit(1);
  }, 10000);

  timeout.unref();

  server.close((error) => {
    clearTimeout(timeout);

    try {
      connection.close();
    } catch (databaseError) {
      console.error(databaseError);
      process.exitCode = 1;
    }

    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", () => {
  shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  shutdown("SIGTERM");
});

server.on("error", (error) => {
  console.error("[MONOLITH] Server error:", error);

  connection.close();
  process.exit(1);
});
