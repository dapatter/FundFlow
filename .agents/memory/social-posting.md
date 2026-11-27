---
name: Social posting pipeline
description: CRM social plan/queue feature, scheduler claim semantics, and platform credential gotchas
---

Social posting is only for VTNAM Sports and Spartan Capital.

**Why:** The user explicitly limited the supported brands to these two.

**How to apply:** Do not enable other client brands when repairing login access or publishing workflows.

- Scheduled social posts publish via the in-process scheduler (60s setInterval in api-server). Posts must be claimed atomically (scheduled → posting via conditional UPDATE) before publishing — autoscale can run multiple instances, so any new publish path must reuse `storage.claimScheduledSocialMediaPost`.
- **Why:** without the claim, overlapping ticks/instances double-post to X/LinkedIn.
- LinkedIn access tokens expire ~60 days; Twitter tokens can be revoked silently (403 on v2.me). Always verify creds with a live API call before building or promising auto-posting. Both were dead as of Aug 17, 2026 (task exists to reconnect).
- Sydney-time scheduling: compute "tomorrow" from Sydney's calendar date via Intl (en-CA), not UTC date — early-morning Sydney is a day ahead of UTC.
