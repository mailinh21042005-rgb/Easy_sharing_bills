import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    bill: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import AdminBillsPage from "@/app/admin/bills/page";

describe("Admin - Xem danh sách bill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const sampleBill = {
    id: "bill-01",
    created_at: new Date("2026-12-20"),
    grand_total: 125000,
    creator: {
      hodem: "Nguyen",
      tenlot: "",
      ten: "Linh",
      username: "linhnguyen",
    },
    group: {
      name: "Nhóm du lịch",
    },
    _count: {
      items: 3,
      participants: 4,
    },
    participants: [
      { total_owed: 50000, is_paid: true },
      { total_owed: 75000, is_paid: false },
    ],
  };

  it("AD_BILL_01 - Admin có thể xem danh sách bill", async () => {
    prismaMock.bill.findMany.mockResolvedValue([sampleBill]);

    const page = await AdminBillsPage();
    const html = renderToStaticMarkup(page);

    expect(prismaMock.bill.findMany).toHaveBeenCalled();
    expect(html).toContain("Nhóm du lịch");
    expect(html).toContain("linhnguyen");
  });

  it("AD_BILL_02 - Truy vấn đúng thông tin người tạo bill", async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);

    await AdminBillsPage();

    expect(prismaMock.bill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          creator: expect.any(Object),
        }),
      }),
    );
  });

  it("AD_BILL_03 - Truy vấn đúng thông tin nhóm liên quan", async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);

    await AdminBillsPage();

    expect(prismaMock.bill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          group: expect.any(Object),
        }),
      }),
    );
  });

  it("AD_BILL_04 - Hiển thị tổng giá trị bill", async () => {
    prismaMock.bill.findMany.mockResolvedValue([sampleBill]);

    const page = await AdminBillsPage();
    const html = renderToStaticMarkup(page);

    expect(html).toContain("125");
  });

  it("AD_BILL_05 - Truy vấn số lượng sản phẩm trong bill", async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);

    await AdminBillsPage();

    expect(prismaMock.bill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          _count: expect.objectContaining({
            select: expect.objectContaining({
              items: true,
            }),
          }),
        }),
      }),
    );
  });

  it("AD_BILL_06 - Truy vấn số người tham gia bill", async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);

    await AdminBillsPage();

    expect(prismaMock.bill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          _count: expect.objectContaining({
            select: expect.objectContaining({
              participants: true,
            }),
          }),
        }),
      }),
    );
  });

  it("AD_BILL_07 - Hiển thị trạng thái khi chưa có bill", async () => {
    prismaMock.bill.findMany.mockResolvedValue([]);

    const page = await AdminBillsPage();
    const html = renderToStaticMarkup(page);

    expect(prismaMock.bill.findMany).toHaveBeenCalled();
    expect(html.length).toBeGreaterThan(0);
  });
});