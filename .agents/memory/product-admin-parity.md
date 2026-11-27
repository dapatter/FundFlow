---
name: Product admin parity
description: Consistency rule for product-specific sections in the centralized admin.
---

Investor-facing tracking and admin capabilities shared by the products must be implemented as reusable functionality and exposed consistently for Spartan Capital, VTNAM Sports, and Ethereal.AI.

**Why:** Adding enquiries, pitch-deck activity, slide engagement, or share activity to only one product section leaves the centralized admin incomplete and creates unnecessary duplicate follow-up work.

**How to apply:** When adding a shared product capability, inspect all three public sites and all three admin sections in the same pass. Use a shared component/API shape with product attribution, while keeping each section filtered to its own records.