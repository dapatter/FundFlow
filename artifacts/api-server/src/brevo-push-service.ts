import { db } from "./db";
import { sql } from "drizzle-orm";
import { logger } from "./lib/logger";
import { getActiveCrmSync, releaseCrmSync, tryAcquireCrmSync } from "./crm-sync-lock";

export interface BrevoPushResult {
  success: boolean;
  synced: number;
  failed: number;
  total: number;
  skipped: number;
  durationMs: number;
  message?: string;
}

const BREVO_BASE = "https://api.brevo.com/v3";
const FOLDER_NAME = "Spartan CRM";
const IMPORT_CHUNK = 5000; // rows per Brevo import request

let brevoPushInFlight = false;
let lastBrevoPushResult: BrevoPushResult | null = null;

export function isBrevoPushRunning(): boolean {
  return brevoPushInFlight || getActiveCrmSync() === "brevo";
}

export function getLastBrevoPushResult(): BrevoPushResult | null {
  return lastBrevoPushResult;
}

function headers(apiKey: string) {
  return { "api-key": apiKey, "Content-Type": "application/json" };
}

function listNameForSource(source: string | null): string {
  return `CRM Source: ${source || "unsorted"}`;
}

async function ensureFolder(apiKey: string): Promise<number> {
  const resp = await fetch(`${BREVO_BASE}/contacts/folders?limit=50`, { headers: headers(apiKey) });
  if (!resp.ok) throw new Error(`Brevo folders fetch failed: ${resp.status}`);
  const body: any = await resp.json();
  const existing = body?.folders?.find((f: any) => f.name === FOLDER_NAME);
  if (existing) return existing.id;
  const create = await fetch(`${BREVO_BASE}/contacts/folders`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({ name: FOLDER_NAME }),
  });
  if (!create.ok) throw new Error(`Brevo folder create failed: ${create.status}`);
  const created: any = await create.json();
  return created.id;
}

async function ensureList(apiKey: string, folderId: number, name: string): Promise<number> {
  // Search existing lists (paginate up to 500)
  for (let offset = 0; offset < 500; offset += 50) {
    const resp = await fetch(`${BREVO_BASE}/contacts/lists?limit=50&offset=${offset}`, { headers: headers(apiKey) });
    if (!resp.ok) throw new Error(`Brevo lists fetch failed: ${resp.status}`);
    const body: any = await resp.json();
    const lists: any[] = body?.lists ?? [];
    const hit = lists.find((l) => l.name === name);
    if (hit) return hit.id;
    if (lists.length < 50) break;
  }
  const create = await fetch(`${BREVO_BASE}/contacts/lists`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({ name, folderId }),
  });
  if (!create.ok) throw new Error(`Brevo list create failed (${name}): ${create.status} ${await create.text().catch(() => "")}`);
  const created: any = await create.json();
  return created.id;
}

function csvEscape(v: string | null | undefined): string {
  const s = (v ?? "").replace(/[\r\n]+/g, " ").trim();
  return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
}

async function importChunk(apiKey: string, rows: string[], listId: number): Promise<void> {
  const fileBody = "EMAIL,FIRSTNAME,LASTNAME\n" + rows.join("\n") + "\n";
  const resp = await fetch(`${BREVO_BASE}/contacts/import`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({
      fileBody,
      listIds: [listId],
      updateExistingContacts: true,
      emptyContactsAttributes: false,
    }),
  });
  if (!resp.ok) {
    throw new Error(`Brevo import failed: ${resp.status} ${await resp.text().catch(() => "")}`);
  }
}

/**
 * Push all contacts to Brevo, grouped into one Brevo list per contact source
 * (folk, form:<deal>, unsorted, ...). Uses Brevo's async bulk import API in
 * chunks, so hundreds of thousands of contacts finish in minutes, not hours.
 */
export async function runBrevoPush(): Promise<BrevoPushResult> {
  const startedAt = Date.now();
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    return { success: false, synced: 0, failed: 0, total: 0, skipped: 0, durationMs: Date.now() - startedAt, message: "BREVO_API_KEY not configured" };
  }
  if (!tryAcquireCrmSync("brevo")) {
    return { success: false, synced: 0, failed: 0, total: 0, skipped: 0, durationMs: Date.now() - startedAt, message: "A Folk or Brevo sync is already running" };
  }
  let synced = 0;
  let failed = 0;
  let total = 0;
  let skipped = 0;
  brevoPushInFlight = true;
  try {
    const folderId = await ensureFolder(apiKey);
    // Keep totals and pages on the same logical population while new contacts
    // continue arriving during a long-running export.
    const exportBoundary = new Date();

    const totalsResult = await db.execute(
      sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE email IS NULL OR email = '')::int AS skipped FROM contacts WHERE created_at <= ${exportBoundary}`
    );
    const totals = totalsResult.rows[0] as { total: number; skipped: number };
    total = totals.total;
    skipped = totals.skipped;
    const sourcesResult = await db.execute(
      sql`SELECT COALESCE(source, '') AS src, count(*)::int AS cnt FROM contacts WHERE created_at <= ${exportBoundary} AND email IS NOT NULL AND email <> '' GROUP BY 1 ORDER BY 2 DESC`
    );
    const sources = (sourcesResult.rows as Array<{ src: string; cnt: number }>);

    for (const { src, cnt } of sources) {
      const listName = listNameForSource(src || null);
      const listId = await ensureList(apiKey, folderId, listName);
      logger.info(`Brevo push: source "${src || "unsorted"}" → list "${listName}" (#${listId}), ${cnt} contacts`);

      // Keyset pagination — stable under concurrent inserts/updates, unlike OFFSET
      let lastEmail = "";
      while (true) {
        const page = await db.execute(
          sql`SELECT email, first_name, last_name FROM contacts WHERE created_at <= ${exportBoundary} AND COALESCE(source, '') = ${src} AND email > ${lastEmail} ORDER BY email LIMIT ${IMPORT_CHUNK}`
        );
        const rows = page.rows as Array<{ email: string; first_name: string | null; last_name: string | null }>;
        if (rows.length === 0) break;
        lastEmail = rows[rows.length - 1]!.email;
        const csvRows = rows.map((r) => `${csvEscape(r.email)},${csvEscape(r.first_name)},${csvEscape(r.last_name)}`);
        try {
          await importChunk(apiKey, csvRows, listId);
          synced += rows.length;
        } catch (err) {
          failed += rows.length;
          logger.error({ err }, `Brevo import chunk failed for source "${src}" after ${lastEmail}`);
        }
        // Be gentle with Brevo's API rate limits
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    const partial = failed > 0;
    const result = {
      success: !partial,
      synced,
      failed,
      total,
      skipped,
      durationMs: Date.now() - startedAt,
      message: partial
        ? `Brevo push finished with errors: ${failed} contacts failed to queue — check server logs`
        : "Brevo push complete: all contacts queued into per-source lists (Brevo finishes imports asynchronously)",
    };
    lastBrevoPushResult = result;
    return result;
  } catch (err) {
    const result: BrevoPushResult = {
      success: false,
      synced,
      failed,
      total,
      skipped,
      durationMs: Date.now() - startedAt,
      message: err instanceof Error ? err.message : "Brevo push failed",
    };
    lastBrevoPushResult = result;
    logger.error({ err }, "Brevo push failed");
    return result;
  } finally {
    brevoPushInFlight = false;
    releaseCrmSync("brevo");
  }
}
