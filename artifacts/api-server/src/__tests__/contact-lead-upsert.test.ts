import { beforeEach, describe, expect, it, vi } from "vitest";

const { returning, onConflictDoUpdate, values, insert } = vi.hoisted(() => {
  const returning = vi.fn();
  const onConflictDoUpdate = vi.fn((_config: unknown) => ({ returning }));
  const values = vi.fn((_rows: unknown) => ({ onConflictDoUpdate }));
  const insert = vi.fn((_table: unknown) => ({ values }));
  return { returning, onConflictDoUpdate, values, insert };
});

vi.mock("../db", () => ({
  db: { insert },
}));

import { contacts } from "@workspace/db";
import { DatabaseStorage } from "../storage";

describe("DatabaseStorage.upsertContactsFromLeads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    returning.mockResolvedValue([{ id: "contact-1" }]);
  });

  it("updates existing contacts on email conflicts with the latest sync metadata", async () => {
    const syncedAt = new Date("2026-09-03T12:00:00.000Z");
    const rawData = { id: "folk-person-1", jobTitle: "Partner" };

    const changed = await new DatabaseStorage().upsertContactsFromLeads([
      {
        email: "person@example.com",
        source: "folk",
        rawData,
        syncedAt,
      },
    ]);

    expect(changed).toBe(1);
    expect(insert).toHaveBeenCalledWith(contacts);
    expect(values).toHaveBeenCalledWith([
      expect.objectContaining({
        email: "person@example.com",
        source: "folk",
        rawData,
        syncedAt,
      }),
    ]);

    const conflict = onConflictDoUpdate.mock.calls[0][0] as {
      target: unknown;
      set: Record<string, unknown>;
    };
    expect(conflict.target).toBe(contacts.email);
    expect(conflict.set).toEqual(
      expect.objectContaining({
        source: expect.anything(),
        rawData: expect.anything(),
        syncedAt: expect.anything(),
      }),
    );
  });
});