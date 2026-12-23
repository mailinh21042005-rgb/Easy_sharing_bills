import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  confirmBillPayment: vi.fn(),
  getSession: vi.fn(),
  userFindUnique: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: mocks.userFindUnique } },
}));
vi.mock("@/lib/bill-payment", () => ({ confirmBillPayment: mocks.confirmBillPayment }));

import { PATCH } from "../app/api/bills/[billId]/pay/route";
const request = (id: string) => PATCH(
  new Request("http://localhost/api/bills/" + id + "/pay", { method: "PATCH" }),
  { params: Promise.resolve({ billId: id }) },
);

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getSession.mockResolvedValue({ user: { id: "payer" } });
  mocks.userFindUnique.mockResolvedValue({ is_active: true });
});

describe("Payment confirmation API", () => {
  it("requires authentication", async () => {
    mocks.getSession.mockResolvedValue(null);
    expect((await request("1")).status).toBe(401);
    expect(mocks.confirmBillPayment).not.toHaveBeenCalled();
  });
  it("rejects invalid IDs", async () => {
    expect((await request("-1")).status).toBe(400);
    expect(mocks.confirmBillPayment).not.toHaveBeenCalled();
  });
  it("returns 404 if the caller has no participation", async () => {
    mocks.confirmBillPayment.mockResolvedValue({ found: false });
    expect((await request("1")).status).toBe(404);
  });
  it("uses the session user and preserves Lam's response contract", async () => {
    mocks.confirmBillPayment.mockResolvedValue({ found: true });
    expect(await (await request("2")).json()).toEqual({
      ok: true, billId: 2, isPaid: true,
    });
    expect(mocks.confirmBillPayment).toHaveBeenCalledWith(expect.anything(), 2, "payer");
  });
});
