import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { normalizePhone } from "../lib/phone";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../../../..");

describe("Ethereal pitch deck mobile numbers", () => {
  it.each([
    [" +61 412 345 678 ", "+61412345678"],
    ["+1 (415) 555-2671", "+14155552671"],
    ["020-7946-0958", "02079460958"],
    ["1234567", "1234567"],
    ["+123456789012345", "+123456789012345"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizePhone(input)).toEqual({ ok: true, phone: expected });
  });

  it.each([
    undefined,
    null,
    "",
    "   ",
    "123456",
    "+1234567890123456",
    "call-me-now",
    "61+412345678",
    "+61.412.345.678",
  ])("rejects missing or invalid input %s", (input) => {
    const result = normalizePhone(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("mobile number");
  });

  it("wires the normalized phone through persistence, notification and CRM", () => {
    const routes = readFileSync(resolve(root, "artifacts/api-server/src/routes/ethereal-routes.ts"), "utf8");
    expect(routes).toContain("normalizePhone(req.body.phone)");
    expect(routes).toContain("{ name, email, phone, company:");
    expect(routes).toContain("sendEtherealPitchDeckRequestNotification({ name, email, phone, company, message })");
    expect(routes).toContain("upsertLeadCentral({ email, name, phone, company:");
  });

  it("wires the form, client payload and both CRM card states", () => {
    const form = readFileSync(resolve(root, "artifacts/ethereal-ai/src/components/forms/PitchDeckRequestForm.tsx"), "utf8");
    const hook = readFileSync(resolve(root, "artifacts/ethereal-ai/src/hooks/use-api.ts"), "utf8");
    const crm = readFileSync(resolve(root, "artifacts/crm/src/pages/ethereal.tsx"), "utf8");
    const crmTypes = readFileSync(resolve(root, "artifacts/crm/src/lib/admin-api.ts"), "utf8");

    expect(form).toContain('name="phone"');
    expect(form).toContain('type="tel"');
    expect(form).toContain('dir="ltr"');
    expect(hook).toContain("phone: data.phone");
    expect(crmTypes).toContain("phone?: string | null");
    expect(crm.match(/href=\{`tel:\$\{req\.phone\}`\}/g)).toHaveLength(2);
    expect(crm.match(/Mobile not recorded/g)).toHaveLength(2);
  });

  it("keeps legacy pitch deck rows valid with a nullable migration", () => {
    const schema = readFileSync(resolve(root, "lib/db/src/schema/schema.ts"), "utf8");
    const migration = readFileSync(resolve(root, "lib/db/migrations/0006_ethereal_pitch_deck_phone.sql"), "utf8");
    const etherealSchema = schema.slice(schema.indexOf("export const etherealPitchDeckRequests"), schema.indexOf("export const etherealPitchDeckViews"));

    expect(etherealSchema).toContain('phone: text("phone")');
    expect(etherealSchema).not.toContain('phone: text("phone").notNull()');
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS phone text/);
    expect(migration).not.toMatch(/NOT NULL/i);
  });

  it("enriches legacy request phones with a single, case-insensitive CRM lookup", () => {
    const storage = readFileSync(resolve(root, "artifacts/api-server/src/storage.ts"), "utf8");
    const method = storage.slice(
      storage.indexOf("async getAllEtherealPitchDeckRequests()"),
      storage.indexOf("async getEtherealPitchDeckRequestById"),
    );

    expect(method).toContain("COALESCE(");
    expect(method).toContain("etherealPitchDeckRequests.phone");
    expect(method).toContain("SELECT ${contacts.phone}");
    expect(method).toContain("lower(${contacts.email}) = lower(${etherealPitchDeckRequests.email})");
    expect(method).toContain("LIMIT 1");
    expect(method.indexOf("etherealPitchDeckRequests.phone")).toBeLessThan(
      method.indexOf("SELECT ${contacts.phone}"),
    );
    expect(method).not.toContain(".update(");
  });

  it("keeps landing locale keys in exact parity", () => {
    const localeDir = resolve(root, "artifacts/ethereal-ai/src/i18n/locales/landing2026");
    const locales = ["en", "ar", "de", "es", "it", "ja", "ko", "pt", "ru", "vi", "zh-CN", "zh-HK"];
    const keyPaths = (value: unknown, prefix = ""): string[] =>
      Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => {
        const path = prefix ? `${prefix}.${key}` : key;
        return child && typeof child === "object" ? keyPaths(child, path) : [path];
      }).sort();
    const english = keyPaths(JSON.parse(readFileSync(resolve(localeDir, "en.json"), "utf8")));

    for (const locale of locales) {
      const json = JSON.parse(readFileSync(resolve(localeDir, `${locale}.json`), "utf8"));
      expect(keyPaths(json), locale).toEqual(english);
      expect(json.pitchForm.mobile).toBeTruthy();
      expect(json.pitchForm.errMobileInvalid).toBeTruthy();
    }
  });
});