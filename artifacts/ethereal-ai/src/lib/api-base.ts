// API base for the Ethereal.AI frontend.
// Empty by default (same-origin, current monorepo deployment).
// When Ethereal is deployed standalone on its own domain, set
// VITE_API_BASE_URL=https://vtnamsports.spartancapital.com.au (no trailing slash)
// so all /api calls hit the shared Spartan API server.
export const API_BASE: string = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
