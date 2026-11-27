---
name: Analytics ID validation
description: Validate visually ambiguous Google tag IDs rather than diagnosing Google configuration from 404 alone.
---

Check letter O versus digit zero when a Google tag script returns 404. VTNAM's stream screenshot resolved this ambiguity after repeated failed checks of a manually supplied ID.

**Why:** A misread character looked like a Google serving or authorization problem and caused unnecessary repeated requests to the user.

**How to apply:** Prefer copied installation snippets and stream screenshots as evidence. Validate the script response and an actual collection request before declaring tracking working. A successful Ads tag test does not confirm GA4 collection.
