import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import path from "path";
import { fileURLToPath } from "url";

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MIGRATIONS_FOLDER = path.join(__dirname, "../migrations");

const BASELINE_MIGRATION_HASH = "0000_absent_penance_baseline";
const BASELINE_MIGRATION_TIMESTAMP = 1782971275578;

async function tableExists(pool: pg.Pool, tableName: string): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    [tableName],
  );
  return result.rows[0]?.exists ?? false;
}

async function migrationHistoryExists(pool: pg.Pool): Promise<boolean> {
  try {
    const result = await pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM drizzle.__drizzle_migrations`,
    );
    return parseInt(result.rows[0]?.count ?? "0", 10) > 0;
  } catch {
    return false;
  }
}

/**
 * Stamp the baseline migration as already applied.
 * Called when the DB schema already exists but has no migration history — i.e.
 * an environment that was provisioned before the migration workflow existed.
 */
async function stampBaseline(pool: pg.Pool): Promise<void> {
  await pool.query(`CREATE SCHEMA IF NOT EXISTS drizzle`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id   SERIAL PRIMARY KEY,
      hash text   NOT NULL,
      created_at bigint
    )
  `);
  await pool.query(
    `INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)`,
    [BASELINE_MIGRATION_HASH, BASELINE_MIGRATION_TIMESTAMP],
  );
  console.log(
    "Stamped baseline migration (existing schema detected, no migration history found).",
  );
}

export async function runMigrations(migrationsFolder?: string): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set before running migrations");
  }

  const folder = migrationsFolder ?? MIGRATIONS_FOLDER;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  // Serialize migrations across concurrently booting instances (e.g. autoscale
  // deployments start several copies at once). Without this, parallel
  // CREATE TABLE IF NOT EXISTS statements can race inside Postgres and fail
  // with "duplicate key value violates unique constraint pg_type_typname_nsp_index".
  const MIGRATION_LOCK_KEY = 727274001;
  const lockClient = await pool.connect();

  try {
    await lockClient.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);

    const schemaAlreadyExists = await tableExists(pool, "users");
    const historyExists = await migrationHistoryExists(pool);

    if (schemaAlreadyExists && !historyExists) {
      await stampBaseline(pool);
    }

    console.log("Running migrations...");
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: folder });
    console.log("Migrations complete.");
  } finally {
    try {
      await lockClient.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]);
    } finally {
      lockClient.release();
      await pool.end();
    }
  }
}

const isMain =
  process.argv[1] !== undefined &&
  path.basename(process.argv[1]).startsWith("migrate") &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  runMigrations().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
}
