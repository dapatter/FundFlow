import { describe, it, expect, vi, beforeEach } from "vitest";

const upsertContactsFromLeads = vi.fn(async (rows: any[]) => rows.length);
vi.mock("../storage", () => ({ storage: { upsertContactsFromLeads } }));
vi.mock("../lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

process.env.FOLK_API_KEY = "test-key";

const { runFolkSync } = await import("../folk-service");

function folkPage(items: any[], nextLink: string | null) {
  return {
    ok: true,
    json: async () => ({ data: { items, pagination: { nextLink } } }),
  } as any;
}

function person(email: string | null, extra: Partial<Record<string, any>> = {}) {
  return {
    id: `per_${email || "noemail"}`,
    firstName: "A",
    lastName: "B",
    emails: email ? [email] : [],
    phones: [],
    urls: [],
    companies: [],
    ...extra,
  };
}

describe("runFolkSync", () => {
  beforeEach(() => {
    upsertContactsFromLeads.mockClear();
    upsertContactsFromLeads.mockImplementation(async (rows: any[]) => rows.length);
  });

  it("imports contacts across multiple pages via pagination.nextLink", async () => {
    const page2Url = "https://api.folk.app/v1/people?limit=100&cursor=abc";
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(folkPage([person("one@x.com")], page2Url))
      .mockResolvedValueOnce(folkPage([person("two@x.com")], null));
    vi.stubGlobal("fetch", fetchMock);

    const result = await runFolkSync();
    expect(result.success).toBe(true);
    expect(result.synced).toBe(2);
    expect(result.total).toBe(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe(page2Url);
    expect(upsertContactsFromLeads).toHaveBeenCalledTimes(2);
    expect((upsertContactsFromLeads.mock.calls[0] as any[])[0][0]).toMatchObject({ email: "one@x.com", source: "folk" });
  });

  it("skips people without an email and dedupes repeated emails", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      folkPage([person(null), person("dup@x.com"), person("DUP@x.com")], null)
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await runFolkSync();
    expect(result.synced).toBe(1);
    expect(result.total).toBe(3);
    expect(result.skipped).toBe(2);
    expect(upsertContactsFromLeads).toHaveBeenCalledTimes(1);
    expect((upsertContactsFromLeads.mock.calls[0] as any[])[0][0].email).toBe("dup@x.com");
  });

  it("stops when nextLink does not advance (loop protection)", async () => {
    const fetchMock = vi.fn(async (url: string) => folkPage([person("same@x.com")], String(url)));
    vi.stubGlobal("fetch", fetchMock);

    const result = await runFolkSync();
    expect(result.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports and retains a Folk API error response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: false, status: 401, text: async () => "unauthorized" }));
    const result = await runFolkSync();
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Folk API error 401/);
  });

  it("counts a failed upsert without aborting the run", async () => {
    upsertContactsFromLeads.mockRejectedValueOnce(new Error("db down") as never);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(
      folkPage([person("bad@x.com"), person("good@x.com")], null)
    ));

    const result = await runFolkSync();
    expect(result.synced).toBe(0);
    expect(result.failed).toBe(2);
    expect(result.total).toBe(2);
  });

  it("reports unchanged rows and duration", async () => {
    upsertContactsFromLeads.mockResolvedValueOnce(1);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(
      folkPage([person("changed@x.com"), person("same@x.com")], null)
    ));

    const result = await runFolkSync();
    expect(result.synced).toBe(1);
    expect(result.unchanged).toBe(1);
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
  });
});
