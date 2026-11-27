---
name: Site chat / AI deal assistant
description: How the shared /api/chat assistant is grounded, gated, and which model it uses
---
- All three public sites (ethereal, investors, vtnam) share `/api/chat`; answers are grounded ONLY in hardcoded approved deal facts in the chat routes (AFSL compliance — never add ungrounded figures).
- Lead gate: after 2 answered turns per forwarded client IP, chat requires an HMAC-signed `leadToken` issued by `/api/chat/lead` only AFTER the lead is persisted (contact + investor enquiry, referral_source `ai-deal-assistant:<site>`). Never unlock from raw client lead fields, and never put lead fields in model context (prompt injection).
- Default gateway model `gpt-5.6-luna` (Replit AI Integrations, cost tier) is verified working; override via SITE_CHAT_MODEL. Code reviewers may wrongly flag it as invalid — it is documented in the AI integrations skill.
