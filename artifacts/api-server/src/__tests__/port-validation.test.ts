/**
 * PORT validation smoke tests.
 *
 * Verifies that validatePort() — the logic extracted from index.ts that runs
 * synchronously before any async work — throws immediately on bad input so
 * the process never reaches a listening state with a broken configuration.
 *
 * Three invariants:
 *   1. Missing PORT (undefined) → throws before any async work.
 *   2. Non-numeric PORT → throws immediately.
 *   3. Non-positive PORT (zero or negative) → throws immediately.
 *   4. Valid PORT → returns the parsed number without throwing.
 */

import { describe, it, expect } from "vitest";
import { validatePort } from "../lib/validatePort";

describe("validatePort()", () => {
  it("throws when PORT is undefined (not provided)", () => {
    expect(() => validatePort(undefined)).toThrow(
      "PORT environment variable is required but was not provided.",
    );
  });

  it("throws when PORT is an empty string", () => {
    expect(() => validatePort("")).toThrow(
      "PORT environment variable is required but was not provided.",
    );
  });

  it("throws when PORT is a non-numeric string", () => {
    expect(() => validatePort("abc")).toThrow('Invalid PORT value: "abc"');
  });

  it("throws when PORT is a float string that parses to a valid number but is mixed", () => {
    expect(() => validatePort("3000abc")).toThrow(
      'Invalid PORT value: "3000abc"',
    );
  });

  it("throws when PORT is zero", () => {
    expect(() => validatePort("0")).toThrow('Invalid PORT value: "0"');
  });

  it("throws when PORT is negative", () => {
    expect(() => validatePort("-1")).toThrow('Invalid PORT value: "-1"');
  });

  it("returns the parsed port number for a valid value", () => {
    expect(validatePort("3000")).toBe(3000);
  });

  it("returns the parsed port number for another valid value", () => {
    expect(validatePort("8080")).toBe(8080);
  });
});
