/**
 * Validates the PORT environment variable and returns a parsed port number.
 * Throws synchronously with a descriptive message on any invalid input so
 * the process fails immediately at startup rather than silently mid-request.
 */
export function validatePort(raw: string | undefined): number {
  if (!raw) {
    throw new Error(
      "PORT environment variable is required but was not provided.",
    );
  }

  const port = Number(raw);

  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${raw}"`);
  }

  return port;
}
