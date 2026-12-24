import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  userFindUnique: vi.fn(),
  friendCount: vi.fn(),
  memberships: vi.fn(),
  billCount: vi.fn(),
  alertCount: vi.fn(),
  dispatch: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/bill-notifications", () => ({ dispatchDueBillReminders: mocks.dispatch }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    friend: { count: mocks.friendCount },
    groupMember: { findMany: mocks.memberships },
    notification: { count: mocks.billCount },
    reputationAlert: { count: mocks.alertCount },
  },
}));
import { GET } from "../app/api/notifications/unread/route";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue({ user: { id: "payer" } });
  mocks.userFindUnique.mockResolvedValue({ is_active: true });
  mocks.friendCount.mockResolvedValue(0);
  mocks.memberships.mockResolvedValue([]);
  mocks.billCount.mockResolvedValue(0);
  mocks.alertCount.mockResolvedValue(0);
});

describe("Unread notification indicator", () => {
  const request = () => GET(new Request("http://localhost/api/notifications/unread"));
  it("includes unread reputation alerts", async () => {
    mocks.alertCount.mockResolvedValue(1);
    expect(await (await request()).json()).toEqual({
      hasUnreadNotifications: true, hasUnreadGroups: false,
    });
    expect(mocks.alertCount).toHaveBeenCalledWith({
      where: expect.objectContaining({ recipient_user_id: "payer", read_at: null }),
    });
  });
  it("preserves unread bill notifications", async () => {
    mocks.billCount.mockResolvedValue(1);
    expect(await (await request()).json()).toEqual({
      hasUnreadNotifications: true, hasUnreadGroups: false,
    });
  });
  it("returns false when all notifications are read", async () => {
    expect(await (await request()).json()).toEqual({
      hasUnreadNotifications: false, hasUnreadGroups: false,
    });
  });
});
