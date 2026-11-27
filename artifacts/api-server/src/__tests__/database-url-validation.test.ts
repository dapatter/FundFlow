/**
 * DATABASE_URL validation smoke tests.
 *
 * Verifies that validateDatabaseUrl() — the logic that runs synchronously
 * before any async work — throws immediately on bad input so the process
 * never reaches a listening state with a broken database configuration.
 *
 * Four invariants:
 *   1. Missing DATABASE_URL (undefined) → throws before any async work.
 *   2. Empty string → throws immediately.
 *   3. Non-URL string → throws immediately.
 *   4. Valid postgres URL → passes through unchanged.
 */

import { describe, it, expect } from "vitest";
import { validateDatabaseUrl } from "../lib/validateDatabaseUrl";

describe("validateDatabaseUrl()", () => {
  it("throws when DATABASE_URL is undefined (not provided)", () => {
    expect(() => validateDatabaseUrl(undefined)).toThrow(
      "DATABASE_URL environment variable is required but was not provided.",
    );
  });

  it("throws when DATABASE_URL is an empty string", () => {
    expect(() => validateDatabaseUrl("")).toThrow(
      "DATABASE_URL environment variable is required but was not provided.",
    );
  });

  it("throws when DATABASE_URL is a non-URL string", () => {
    expect(() => validateDatabaseUrl("not-a-url")).toThrow(
      "Invalid DATABASE_URL value: not a valid URL.",
    );
  });

  it("throws when DATABASE_URL uses a non-postgres protocol", () => {
    expect(() =>
      validateDatabaseUrl("mysql://user:pass@localhost/db"),
    ).toThrow(
      'Invalid DATABASE_URL value: expected a postgres:// or postgresql:// URL but got "mysql://"',
    );
  });

  it("returns the original string for a valid postgres:// URL", () => {
    const url = "postgres://user:pass@localhost:5432/mydb";
    expect(validateDatabaseUrl(url)).toBe(url);
  });

  it("returns the original string for a valid postgresql:// URL", () => {
    const url = "postgresql://user:pass@localhost:5432/mydb";
    expect(validateDatabaseUrl(url)).toBe(url);
  });
});
