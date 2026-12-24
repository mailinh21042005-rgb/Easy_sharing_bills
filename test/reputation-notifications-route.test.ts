import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  userFindUnique: vi.fn(),
  findMany: vi.fn(),
  updateMany: vi.fn(),
  findFirst: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    reputationAlert: {
      findMany: mocks.findMany, updateMany: mocks.updateMany, findFirst: mocks.findFirst,
    },
  },
}));

import { GET, PATCH } from "../app/api/notifications/reputation/route";
const url = "http://localhost/api/notifications/reputation";
const request = (body: unknown) => new Request(url, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue({ user: { id: "payer" } });
  mocks.userFindUnique.mockResolvedValue({ is_active: true });
});

describe("Reputation notification API", () => {
  it("requires login", async () => {
    mocks.getSession.mockResolvedValue(null);
    expect((await GET(new Request(url))).status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
  it("rejects inactive accounts", async () => {
    mocks.userFindUnique.mockResolvedValue({ is_active: false });
    expect((await PATCH(request({ id: 1 }))).status).toBe(403);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("limits list to the recipient and personal/current-group alerts", async () => {
    mocks.findMany.mockResolvedValue([]);
    expect(await (await GET(new Request(url))).json()).toEqual([]);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        recipient_user_id: "payer",
        OR: [
          { group_id: null, subject_user_id: "payer" },
          { group: { members: { some: { user_id: "payer" } } } },
        ],
      },
    }));
  });
  it("rejects invalid alert IDs", async () => {
    expect((await PATCH(request({ id: -1 }))).status).toBe(400);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("does not mark someone else's alert", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    mocks.findFirst.mockResolvedValue(null);
    expect((await PATCH(request({ id: 5 }))).status).toBe(404);
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 5, recipient_user_id: "payer", read_at: null }),
    }));
  });
  it("marks an authorized alert as read", async () => {
    mocks.updateMany.mockResolvedValue({ count: 1 });
    expect(await (await PATCH(request({ id: 5 }))).json()).toEqual({ ok: true });
  });
  it("is idempotent for an authorized already-read alert", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    mocks.findFirst.mockResolvedValue({ id: 5 });
    expect(await (await PATCH(request({ id: 5 }))).json()).toEqual({ ok: true });
  });
});
