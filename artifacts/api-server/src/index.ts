import path from "path";
import app from "./app";
import { startServer } from "./boot";
import { validateDatabaseUrl } from "./lib/validateDatabaseUrl";
import { validatePort } from "./lib/validatePort";
// Side-effect import: starts the social media scheduler and daily CRM sync
import "./scheduler-service";

const port = validatePort(process.env["PORT"]);
validateDatabaseUrl(process.env["DATABASE_URL"]);

const migrationsFolder = path.resolve(
  import.meta.dirname,
  "../../../lib/db/migrations",
);
const publicPath = path.resolve(import.meta.dirname, "public");
const assetsPath = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "attached_assets",
);

startServer(app, { port, migrationsFolder, publicPath, assetsPath });
