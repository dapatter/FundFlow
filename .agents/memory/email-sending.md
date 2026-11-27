---
name: Email sending
description: What email providers work and don't from the Replit hosted environment
---

**Working solution: Brevo SMTP**
- Host: `smtp-relay.brevo.com:587`
- `BREVO_SMTP_USER` = Brevo account login email (e.g. `ab2577001@smtp-brevo.com`) — NOT a Gmail address
- `BREVO_SMTP_KEY` = SMTP key from Brevo → SMTP & API → SMTP tab (starts with `xsmtpsib-`, 90 chars)
- Replit server IP `35.230.46.224` must be authorized in Brevo → Senders & IP → Authorized IPs
- Sender email (`dp@spartancapital.com.au`) must be verified in Brevo → Senders & IP → Senders

**Brevo API key works (as of Aug 2026):** `BREVO_API_KEY` is valid for the REST API (events, blocked contacts). `BREVO_MCP_KEY` is invalid (401).

**Silent-block gotcha:** Brevo blocklists any address that ever hard-bounced (e.g. from test sends to fake addresses). Sends to blocked addresses return SMTP success — app marks email "Sent" — but Brevo logs event `blocked` and never delivers. Diagnose via `GET /v3/smtp/statistics/events?email=...`; unblock via `DELETE /v3/smtp/blockedContacts/{email}` with BREVO_API_KEY. Never send test emails to fake @example.com addresses via Brevo — they poison the blocklist.

**What doesn't work:**
- BREVO_MCP_KEY (401 Key not found)
- Gmail SMTP (`smtp.gmail.com`): 535 auth failure — cloud host blocks it
- Resend: API key was invalid/stale

**Why SMTP_USER matters:** Brevo requires the Brevo-generated login (ab2577001@smtp-brevo.com format), not the user's personal email as username.

**Test email bug fixed:** The `/api/admin/test-email` endpoint was hardcoding `token=test-token` which is invalid and sends users to the landing page. Fixed to look up a real live approved token from the DB for the `to` email, falling back to any approved request.

**How to apply:** If email breaks again — check logs for `525 Unauthorized IP` (re-authorize IP in Brevo), `535 Auth failed` (wrong SMTP_USER or SMTP_KEY), or `401 Key not found` (wrong key type used). The sender domain/email must also be verified in Brevo.

## Deliverability (Aug 2026)
Brevo SMTP sends succeed but land in spam: domain SPF record lists google/hubspot/sendgrid with `-all` but NOT `include:spf.brevo.com`, and no Brevo DKIM (`mail._domainkey`) record exists. brevo-code TXT + DMARC (p=none, rua brevo) ARE present. FIXED Aug 8 2026: SPF now includes spf.brevo.com; brevo1/brevo2._domainkey CNAMEs live and verified in Brevo. Spam issue was pre-fix sends + bulk-send reputation. Check live DNS via `curl https://dns.google/resolve?name=...&type=TXT` (dig unavailable).

## Update Aug 8 2026
BREVO_API_KEY (REST) now WORKS — dev cascade test sent via Brevo API successfully. Earlier "all API keys invalid" note is stale. If prod form submissions don't email while dev cascade works, suspect stale prod build/env → republish first.

## Brevo contact imports (Nov 2026)
- User confirmed their bulk Gmail lists are opted in; don't re-ask consent for imports they supply — just import.
- `/v3/contacts/import` fileBody: parse source CSV properly and strip stray `"` from fields. A lone quote makes Brevo swallow following rows silently (process says "completed" but list is short). Always verify list counts after import.
