/**
 * Validates the DATABASE_URL environment variable and returns the connection string.
 * Throws synchronously with a descriptive message on any invalid input so
 * the process fails immediately at startup rather than silently mid-request.
 */
export function validateDatabaseUrl(raw: string | undefined): string {
  if (!raw) {
    throw new Error(
      "DATABASE_URL environment variable is required but was not provided.",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid DATABASE_URL value: not a valid URL.`);
  }

  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    throw new Error(
      `Invalid DATABASE_URL value: expected a postgres:// or postgresql:// URL but got "${parsed.protocol}//"`,
    );
  }

  return raw;
}
