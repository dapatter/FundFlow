import { describe, expect, it } from "vitest";
import {
  getActiveCrmSync,
  releaseCrmSync,
  tryAcquireCrmSync,
} from "../crm-sync-lock";

describe("CRM sync lock", () => {
  it("admits only one sync owner at a time", () => {
    expect(tryAcquireCrmSync("folk")).toBe(true);
    expect(getActiveCrmSync()).toBe("folk");
    expect(tryAcquireCrmSync("brevo")).toBe(false);

    releaseCrmSync("folk");
    expect(tryAcquireCrmSync("brevo")).toBe(true);
    expect(getActiveCrmSync()).toBe("brevo");
    releaseCrmSync("brevo");
    expect(getActiveCrmSync()).toBeNull();
  });

  it("does not let a non-owner release the active claim", () => {
    expect(tryAcquireCrmSync("folk")).toBe(true);
    releaseCrmSync("brevo");
    expect(getActiveCrmSync()).toBe("folk");
    releaseCrmSync("folk");
  });
});