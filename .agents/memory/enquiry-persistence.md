---
name: Enquiry persistence before success
description: Prevent silent lead loss from autofill-sensitive honeypots.
---

Do not return successful enquiry submission without saving the enquiry. Avoid hidden fields with common autofill names such as website as a reason to silently discard leads.

**Why:** Production returned success for an enquiry with no saved record or notification; the legacy website honeypot was the only intentional success-without-save path. Autofill was a plausible trigger, not directly observed.

**How to apply:** Preserve validation and rate limiting. Any new spam rejection must be explicit and diagnosable. Log notification failures separately from persistence failures, without exposing contact data.
