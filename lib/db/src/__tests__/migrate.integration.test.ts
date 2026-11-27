/**
 * Migration integration test.
 *
 * Provisions a fresh, isolated Postgres database, runs the full migration
 * suite against it via runMigrations(), then drops the database.  Any SQL
 * syntax error, missing-column reference, or other migration failure causes
 * the test — and therefore the build — to fail, catching broken migration
 * files before they reach production.
 *
 * DATABASE_URL must be set.  If it is absent the test fails immediately with
 * a clear error (it does NOT skip) so that a missing environment variable
 * cannot cause a broken migration to slip through undetected.
 *
 * The test creates and immediately drops a dedicated test database, so it
 * never touches application data.
 */

import { describe, it, beforeAll, afterAll, expect } from "vitest";
import pg from "pg";
import { randomBytes } from "crypto";
import path from "path";
import { fileURLToPath } from "url";
import { runMigrations } from "../migrate.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MIGRATIONS_FOLDER = path.resolve(__dirname, "../../migrations");

const TEST_DB_NAME = `test_migrations_${randomBytes(4).toString("hex")}`;

function buildAdminUrl(baseUrl: string): string {
  const url = new URL(baseUrl);
  url.pathname = "/postgres";
  return url.toString();
}

function buildTestDbUrl(baseUrl: string, dbName: string): string {
  const url = new URL(baseUrl);
  url.pathname = `/${dbName}`;
  return url.toString();
}

describe("runMigrations() — real SQL against ephemeral Postgres", () => {
  let adminPool: pg.Pool;
  let testDbUrl: string;
  let originalDbUrl: string | undefined;

  beforeAll(async () => {
    const baseUrl = process.env.DATABASE_URL;
    if (!baseUrl) {
      throw new Error(
        "DATABASE_URL is not set. " +
          "This integration test requires a running Postgres instance. " +
          "Set DATABASE_URL to a valid connection string before running the test suite.",
      );
    }

    originalDbUrl = baseUrl;
    adminPool = new pg.Pool({ connectionString: buildAdminUrl(baseUrl) });
    await adminPool.query(`CREATE DATABASE "${TEST_DB_NAME}"`);
    testDbUrl = buildTestDbUrl(baseUrl, TEST_DB_NAME);
  });

  afterAll(async () => {
    process.env.DATABASE_URL = originalDbUrl;
    if (adminPool) {
      try {
        await adminPool.query(`DROP DATABASE IF EXISTS "${TEST_DB_NAME}"`);
      } finally {
        await adminPool.end();
      }
    }
  });

  it("applies all migrations to a fresh database without errors", async () => {
    process.env.DATABASE_URL = testDbUrl;
    await expect(runMigrations(MIGRATIONS_FOLDER)).resolves.not.toThrow();
  });

  it("is idempotent — running migrations twice does not error", async () => {
    process.env.DATABASE_URL = testDbUrl;
    await expect(runMigrations(MIGRATIONS_FOLDER)).resolves.not.toThrow();
  });
});
