import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  upsertContactFromLead: vi.fn(),
  createInvestorEnquiry: vi.fn(),
  sendEnquiryNotificationEmail: vi.fn(),
}));
vi.mock("../storage", () => ({ storage: mocks }));
vi.mock("../email-service", () => ({
  sendEnquiryNotificationEmail: mocks.sendEnquiryNotificationEmail,
}));
vi.mock("../lib/logger", () => ({ logger: { error: vi.fn() } }));
import { registerClientRoutes } from "../routes/client-routes";

function handler() {
  const routes = new Map<string, Function>();
  const app = {
    post: (path: string, fn: Function) => routes.set(path, fn),
    get: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(),
  };
  registerClientRoutes(app as any);
  return routes.get("/api/investors/enquiry")!;
}

describe("Spartan enquiry persistence", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.upsertContactFromLead.mockResolvedValue({ id: "test-contact" });
    mocks.createInvestorEnquiry.mockResolvedValue({ id: "test-enquiry" });
    mocks.sendEnquiryNotificationEmail.mockResolvedValue(true);
  });

  it("saves an enquiry even when old browser autofill fills website", async () => {
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await handler()({
      body: { name: "Test", email: "test@example.com", website: "autofilled.example" },
      headers: {}, ip: "test-autofill",
    }, res);
    expect(mocks.createInvestorEnquiry).toHaveBeenCalledOnce();
    expect(res.json).toHaveBeenCalledWith({ success: true });
    await vi.waitFor(() => expect(mocks.sendEnquiryNotificationEmail).toHaveBeenCalledOnce());
  });

  it("does not show success or send mail if saving fails", async () => {
    mocks.createInvestorEnquiry.mockRejectedValue(new Error("database unavailable"));
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await handler()({
      body: { name: "Test", email: "test2@example.com" }, headers: {}, ip: "test-failure",
    }, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).not.toHaveBeenCalledWith({ success: true });
    expect(mocks.sendEnquiryNotificationEmail).not.toHaveBeenCalled();
  });
});
