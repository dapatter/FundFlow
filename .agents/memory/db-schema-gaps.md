---
name: DB schema gaps after task merges
description: Drizzle-kit push always fails in non-TTY post-merge scripts; new columns must be applied manually
---

`drizzle-kit push` requires an interactive TTY to confirm data-loss statements (e.g. dropping tables). The post-merge script always fails silently. Task agents that add DB columns/tables to the schema file do NOT actually apply them to the live dev database.

**How to apply:** After any task merge that adds DB schema changes, run `executeSql` to apply the DDL manually:
- `ALTER TABLE x ADD COLUMN IF NOT EXISTS y TYPE`
- `CREATE TABLE IF NOT EXISTS ...`

Then verify with a test API call. The publish flow applies schema to production automatically.

**Why:** Confirmed multiple times — `email_sent`, `token_expires_at`, `pitch_deck_views` table all missing despite task claiming to apply them.

## Production schema & boot migrations (Aug 7, 2026)
- Prod DB schema is applied by Replit's Publish flow (dev-vs-prod diff, user confirms destructive changes in the Publish UI). Never run DDL against prod; executeSql prod is read-only.
- api-server runs drizzle migrations at boot. In autoscale prod, multiple instances boot at once and CREATE TABLE IF NOT EXISTS races fail with "duplicate key ... pg_type_typname_nsp_index". Fixed with pg_advisory_lock in lib/db/src/migrate.ts — keep the lock if migrate.ts is rewritten.
