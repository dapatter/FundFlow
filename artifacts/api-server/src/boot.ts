import type { Express } from "express";
import type { Server } from "http";
import express from "express";
import { logger } from "./lib/logger";
import { runMigrations } from "@workspace/db/migrate";
import { registerRoutes } from "./routes/routes";

export interface BootOptions {
  port: number;
  migrationsFolder: string;
  publicPath: string;
  assetsPath: string;
}

/**
 * Runs the full startup sequence: migrate → serve statics → register routes →
 * start listening.  Throws on any failure; callers are responsible for calling
 * process.exit(1) if they want a hard crash.
 */
export async function boot(app: Express, options: BootOptions): Promise<Server> {
  const { port, migrationsFolder, publicPath, assetsPath } = options;

  logger.info("Running database migrations...");
  await runMigrations(migrationsFolder);
  logger.info("Database migrations complete.");

  app.use(express.static(publicPath));
  app.use("/attached_assets", express.static(assetsPath));

  const server = await registerRoutes(app);

  app.use((err: any, _req: any, res: any, _next: any) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    logger.error({ err }, "Unhandled error");
    res.status(status).json({ message });
  });

  await new Promise<void>((resolve, reject) => {
    server.listen({ port, host: "0.0.0.0" }, resolve);
    server.once("error", reject);
  });

  logger.info({ port }, "Server listening");

  // Log outbound IP so we know which IP to whitelist in Brevo SMTP
  fetch("https://api.ipify.org?format=json")
    .then((r) => r.json())
    .then((d: any) => logger.info({ outboundIp: d.ip }, "Server outbound IP — add this to Brevo authorized senders if SMTP fails"))
    .catch(() => {});

  server.on("error", (error: any) => {
    logger.error({ err: error }, "Server error");
    if (error.code === "EADDRINUSE") {
      logger.error({ port }, "Port already in use");
      process.exit(1);
    }
  });

  return server;
}

/**
 * Wraps boot() with a top-level error handler that calls process.exit(1) if
 * the startup sequence fails.  This is what index.ts calls so that the entry
 * point stays thin and testable.
 */
export async function startServer(
  app: Express,
  options: BootOptions,
): Promise<void> {
  try {
    await boot(app, options);
  } catch (error: any) {
    logger.error({ err: error }, "Failed to start server");
    process.exit(1);
  }
}
