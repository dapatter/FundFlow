---
name: Pitch deck investor URL format
description: The correct URL format for investor pitch deck access links
---

## Rule
The correct investor access URL is `/pitch-deck?token=TOKEN`, NOT `/?pitchAccess=TOKEN`.

The Admin panel previously generated `/?pitchAccess=TOKEN` which just showed the landing page because the Home page has no `pitchAccess` handler. All four URL constructions in `Admin.tsx` were fixed to use `/pitch-deck?token=TOKEN`.

**Why:** `useSearch()` / `URLSearchParams` in `PitchDeck.tsx` reads `token` from the query string. The `/?pitchAccess=TOKEN` format routes to Home, not PitchDeck, so the token is never read and the investor only sees the landing page.

**How to apply:** Any time an investor access link is constructed (approve, resend, copy), use `${window.location.origin}/pitch-deck?token=${token}`.
