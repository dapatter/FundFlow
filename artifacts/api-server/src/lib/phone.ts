export type PhoneNormalizationResult =
  | { ok: true; phone: string }
  | { ok: false; error: string };

/**
 * Accept common international phone formatting while storing a stable,
 * click-to-call value. A country prefix is encouraged but not required because
 * legitimate domestic mobile numbers are also accepted.
 */
export function normalizePhone(value: unknown): PhoneNormalizationResult {
  const input = typeof value === "string" ? value.trim() : "";
  if (!input) {
    return { ok: false, error: "mobile number is required" };
  }

  if (!/^\+?[\d\s()-]+$/.test(input)) {
    return {
      ok: false,
      error: "mobile number must contain only digits, spaces, parentheses or hyphens, with an optional leading +",
    };
  }

  const phone = input.replace(/[\s()-]/g, "");
  if (!/^\+?\d{7,15}$/.test(phone)) {
    return {
      ok: false,
      error: "mobile number must contain 7 to 15 digits with an optional leading +",
    };
  }

  return { ok: true, phone };
}