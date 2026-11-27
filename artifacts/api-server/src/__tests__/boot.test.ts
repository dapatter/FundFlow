/**
 * Boot sequence smoke tests.
 *
 * Two invariants are verified here:
 *
 *   1. Happy path — when migrations succeed the server reaches the "listening"
 *      state (server.listen is called and the boot() promise resolves).
 *
 *   2. Sad path — when runMigrations() throws, startServer() calls
 *      process.exit(1) so that the process terminates with a non-zero exit
 *      code instead of silently starting in a broken state.
 *
 * Both tests run without a real database or network.  Only the two
 * integration seams — @workspace/db/migrate and ../routes/routes — are
 * mocked; all other boot logic executes from the real production code.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Server } from "http";
import type { Express } from "express";
import { EventEmitter } from "events";

// ---------------------------------------------------------------------------
// Mock seams — declared before the module under test is imported so that
// vi.mock hoisting can substitute them.
// ---------------------------------------------------------------------------

const mockRunMigrations = vi.fn<() => Promise<void>>();

vi.mock("@workspace/db/migrate", () => ({
  runMigrations: (...args: unknown[]) => mockRunMigrations(...args),
}));

const mockRegisterRoutes = vi.fn<(app: Express) => Promise<Server>>();

vi.mock("../routes/routes", () => ({
  registerRoutes: (...args: unknown[]) => mockRegisterRoutes(...args as [Express]),
}));

vi.mock("../lib/logger", () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

// ---------------------------------------------------------------------------
// Module under test — imported after mocks are in place.
// ---------------------------------------------------------------------------

import { boot, startServer } from "../boot";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a minimal fake http.Server that records listen calls. */
function buildMockServer() {
  const emitter = new EventEmitter() as EventEmitter & {
    listen: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    listening: boolean;
  };

  emitter.listen = vi.fn(
    (_opts: unknown, cb?: () => void) => {
      emitter.listening = true;
      if (typeof cb === "function") cb();
      return emitter;
    },
  );
  emitter.close = vi.fn((cb?: () => void) => {
    emitter.listening = false;
    cb?.();
    return emitter;
  });
  emitter.listening = false;

  return emitter;
}

const OPTS = {
  port: 9876,
  migrationsFolder: "/fake/migrations",
  publicPath: "/fake/public",
  assetsPath: "/fake/assets",
};

// ---------------------------------------------------------------------------
// Suite 1 — Happy path: migrations succeed → server reaches listening state
// ---------------------------------------------------------------------------

describe("boot() — happy path", () => {
  let mockServer: ReturnType<typeof buildMockServer>;

  beforeEach(() => {
    vi.resetAllMocks();
    mockServer = buildMockServer();
    mockRunMigrations.mockResolvedValue(undefined);
    mockRegisterRoutes.mockResolvedValue(mockServer as unknown as Server);
  });

  afterEach(async () => {
    if (mockServer.listening) {
      await new Promise<void>((resolve) =>
        mockServer.close(() => resolve()),
      );
    }
  });

  it("resolves and calls server.listen when migrations succeed", async () => {
    const { default: express } = await import("express");
    const app = express();

    const server = await boot(app, OPTS);

    expect(mockRunMigrations).toHaveBeenCalledOnce();
    expect(mockRunMigrations).toHaveBeenCalledWith(OPTS.migrationsFolder);

    expect(mockRegisterRoutes).toHaveBeenCalledOnce();

    expect(mockServer.listen).toHaveBeenCalledOnce();
    const [listenOpts] = mockServer.listen.mock.calls[0] as [{ port: number; host: string }, unknown];
    expect(listenOpts.port).toBe(OPTS.port);
    expect(listenOpts.host).toBe("0.0.0.0");

    expect(server).toBe(mockServer);
  });
});

// ---------------------------------------------------------------------------
// Suite 2 — Sad path: migration failure → process exits non-zero
// ---------------------------------------------------------------------------

describe("startServer() — migration failure", () => {
  let exitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.resetAllMocks();
    exitSpy = vi
      .spyOn(process, "exit")
      .mockImplementation((_code?: string | number | null | undefined) => {
        throw new Error(`process.exit(${_code}) called`);
      });
  });

  afterEach(() => {
    exitSpy.mockRestore();
  });

  it("calls process.exit(1) when runMigrations throws", async () => {
    mockRunMigrations.mockRejectedValue(new Error("DB connection refused"));

    const { default: express } = await import("express");
    const app = express();

    await expect(startServer(app, OPTS)).rejects.toThrow("process.exit(1) called");

    expect(exitSpy).toHaveBeenCalledOnce();
    expect(exitSpy).toHaveBeenCalledWith(1);

    expect(mockRegisterRoutes).not.toHaveBeenCalled();
  });

  it("does not start listening when migrations fail", async () => {
    mockRunMigrations.mockRejectedValue(new Error("Migration SQL error"));
    const mockServer = buildMockServer();
    mockRegisterRoutes.mockResolvedValue(mockServer as unknown as Server);

    const { default: express } = await import("express");
    const app = express();

    await expect(startServer(app, OPTS)).rejects.toThrow("process.exit(1) called");

    expect(mockServer.listen).not.toHaveBeenCalled();
  });
});
