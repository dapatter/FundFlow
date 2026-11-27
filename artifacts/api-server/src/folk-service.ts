import { storage, type ContactLeadUpsert } from "./storage";
import { logger } from "./lib/logger";
import { getActiveCrmSync, releaseCrmSync, tryAcquireCrmSync } from "./crm-sync-lock";

export interface FolkSyncResult {
  success: boolean;
  synced: number;
  failed: number;
  total: number;
  skipped: number;
  unchanged: number;
  durationMs: number;
  message?: string;
}

interface FolkPerson {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  jobTitle?: string | null;
  emails?: string[];
  phones?: string[];
  urls?: string[];
  companies?: Array<{ id: string; name: string }>;
  addresses?: unknown[];
  [key: string]: unknown;
}

export function isFolkConfigured(): boolean {
  return Boolean(process.env.FOLK_API_KEY);
}

// Prevents overlapping manual + scheduled runs
let folkSyncInFlight = false;
let lastFolkSyncResult: FolkSyncResult | null = null;

export function isFolkSyncRunning(): boolean {
  return folkSyncInFlight || getActiveCrmSync() === "folk";
}

export function getLastFolkSyncResult(): FolkSyncResult | null {
  return lastFolkSyncResult;
}

// Overridable for tests
export const FOLK_BASE_URL = process.env.FOLK_API_BASE_URL || "https://api.folk.app";

/**
 * Pull all people from Folk and upsert them into the central contacts table.
 * Cursor-paginated; skips people without an email address (email is the
 * unique key of the contacts table).
 */
export async function runFolkSync(): Promise<FolkSyncResult> {
  const startedAt = Date.now();
  const apiKey = process.env.FOLK_API_KEY;
  if (!apiKey) {
    return { success: false, synced: 0, failed: 0, total: 0, skipped: 0, unchanged: 0, durationMs: Date.now() - startedAt, message: "FOLK_API_KEY not configured" };
  }
  if (!tryAcquireCrmSync("folk")) {
    return { success: false, synced: 0, failed: 0, total: 0, skipped: 0, unchanged: 0, durationMs: Date.now() - startedAt, message: "A Folk or Brevo sync is already running" };
  }
  let synced = 0;
  let failed = 0;
  let total = 0;
  let skipped = 0;
  let unchanged = 0;
  folkSyncInFlight = true;
  try {
  const seen = new Set<string>();

  const firstUrl = new URL(`${FOLK_BASE_URL}/v1/people`);
  firstUrl.searchParams.set("limit", "100");
  let nextUrl: string | null = firstUrl.toString();
  const MAX_PAGES = 5000;

  for (let page = 0; page < MAX_PAGES && nextUrl; page++) {
    const resp = await fetch(nextUrl, { headers: { Authorization: `Bearer ${apiKey}` } });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`Folk API error ${resp.status}: ${text.slice(0, 200)}`);
    }
    const body: any = await resp.json();
    const items: FolkPerson[] = body?.data?.items ?? [];
    if (page > 0 && page % 25 === 0) {
      logger.info(`Folk sync progress: page ${page}, ${synced} synced so far`);
    }

    const batch: ContactLeadUpsert[] = [];
    for (const person of items) {
      total++;
      const email = person.emails?.[0]?.trim().toLowerCase();
      if (!email) {
        skipped++;
        continue;
      }
      if (seen.has(email)) {
        skipped++;
        continue;
      }
      seen.add(email);
      const linkedInUrl = person.urls?.find((u) => typeof u === "string" && u.includes("linkedin.com")) ?? null;
      batch.push({
        email,
        firstName: person.firstName || (person.fullName || "").split(" ")[0] || null,
        lastName: person.lastName || (person.fullName || "").split(" ").slice(1).join(" ") || null,
        phone: person.phones?.[0] ?? null,
        company: person.companies?.[0]?.name ?? null,
        jobTitle: person.jobTitle || null,
        linkedInUrl,
        source: "folk",
        rawData: person,
        syncedAt: new Date(),
      });
    }
    if (batch.length > 0) {
      try {
        const changed = await storage.upsertContactsFromLeads(batch);
        synced += changed;
        unchanged += batch.length - changed;
      } catch (err) {
        failed += batch.length;
        logger.error({ err }, `Folk sync batch failed for ${batch.length} contacts`);
      }
    }

    // Folk paginates via data.pagination.nextLink (a full URL); stop when
    // absent, when it doesn't advance, or when a page comes back empty.
    const nextLink: string | null = body?.data?.pagination?.nextLink ?? null;
    if (!nextLink || nextLink === nextUrl || items.length === 0) {
      nextUrl = null;
    } else {
      nextUrl = nextLink;
      if (page === MAX_PAGES - 1) {
        logger.warn("Folk sync hit the page safety cap; workspace may have more people than were synced");
        const result = { success: true, synced, failed, total, skipped, unchanged, durationMs: Date.now() - startedAt, message: "Folk sync partial: page cap reached" };
        lastFolkSyncResult = result;
        return result;
      }
    }
  }

  const result = { success: failed === 0, synced, failed, total, skipped, unchanged, durationMs: Date.now() - startedAt, message: "Folk sync complete" };
  lastFolkSyncResult = result;
  return result;
  } catch (err) {
    const result: FolkSyncResult = {
      success: false,
      synced,
      failed,
      total,
      skipped,
      unchanged,
      durationMs: Date.now() - startedAt,
      message: err instanceof Error ? err.message : "Folk sync failed",
    };
    lastFolkSyncResult = result;
    logger.error({ err }, "Folk sync failed");
    return result;
  } finally {
    folkSyncInFlight = false;
    releaseCrmSync("folk");
  }
}
