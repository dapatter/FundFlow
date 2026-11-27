---
name: Standalone frontends (consolidated)
description: History of the separate Ethereal/investors Replit apps and the multi-domain gateway that replaced them
---
As of Sep 2, 2026 consolidation is LIVE: this workspace is the single source of truth and one production deployment serves the Ethereal, Investors, and VTNAM sites.
**Why:** previously Ethereal & investors pages were copied to separate Replit apps/domains; edits here didn't reach them.
**How to apply:** all frontend edits here reach production once the user republishes. Follow `docs/multi-domain-publishing.md` for domain cutover, verification, rollback, and safe retirement of the old standalone apps.

The public hostname `etherealai.spartancapital.com.au` must remain blocked.
**Why:** The user explicitly confirmed this site is supposed to be blocked after the client stopped paying.
**How to apply:** Preserve Spartan's shared backend and administrative data. Do not restore public Ethereal hosting on this hostname without the user's instruction. Gateway changes require publishing before they affect the live domain.
