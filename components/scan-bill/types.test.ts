import { describe, expect, it } from "vitest";
import {
  BillAssignments,
  BillItem,
  Participant,
  calculateBillSplit,
  formatVND,
} from "./types";

describe("formatVND", () => {
  it("định dạng số tiền VNĐ có dấu phân cách hàng nghìn và làm tròn số nguyên", () => {
    expect(formatVND(50000)).toBe("₫50.000");
    expect(formatVND(12345.6)).toBe("₫12.346");
  });
});

describe("calculateBillSplit", () => {
  const participants: Participant[] = [
    { id: "u1", name: "Linh" },
    { id: "u2", name: "Nhi" },
    { id: "u3", name: "Minh" },
  ];

  it("chia đều tiền món ăn khi mỗi người ăn 1 khẩu phần bằng nhau", () => {
    const items: BillItem[] = [
      {
        id: "item-1",
        name: "Lẩu Thái",
        quantity: 1,
        unitPrice: 300000,
        totalPrice: 300000,
      },
    ];
    const assignments: BillAssignments = {
      "item-1": { u1: 1, u2: 1, u3: 1 },
    };

    const result = calculateBillSplit(items, 300000, participants, assignments);

    expect(result.unassignedCount).toBe(0);
    expect(result.unassignedAmount).toBe(0);
    expect(result.hasDiscountOrFee).toBe(false);
    expect(result.summaryList.map((p) => p.finalTotal)).toEqual([
      100000, 100000, 100000,
    ]);
  });

  it("chia đúng tỷ lệ khi mỗi người ăn số khẩu phần khác nhau (số nguyên & thập phân)", () => {
    const items: BillItem[] = [
      {
        id: "item-1",
        name: "Gà rán (4 miếng)",
        quantity: 4,
        unitPrice: 30000,
        totalPrice: 120000,
      },
      {
        id: "item-2",
        name: "Khoai tây chiên",
        quantity: 1,
        unitPrice: 40000,
        totalPrice: 40000,
      },
    ];
    const assignments: BillAssignments = {
      // Tổng 4 phần: Linh 2 (60k), Nhi 1 (30k), Minh 1 (30k)
      "item-1": { u1: 2, u2: 1, u3: 1 },
      // Tổng 2 phần: Linh 1.5 (30k), Nhi 0.5 (10k)
      "item-2": { u1: 1.5, u2: 0.5 },
    };

    const result = calculateBillSplit(items, 160000, participants, assignments);

    const linh = result.summaryList.find((p) => p.id === "u1");
    const nhi = result.summaryList.find((p) => p.id === "u2");
    const minh = result.summaryList.find((p) => p.id === "u3");

    expect(linh?.finalTotal).toBe(90000);
    expect(nhi?.finalTotal).toBe(40000);
    expect(minh?.finalTotal).toBe(30000);
    expect(linh?.details[0]).toMatchObject({
      name: "Gà rán (4 miếng)",
      portion: 2,
      totalPortions: 4,
      amount: 60000,
    });
  });

  it("tự động điều chỉnh tiền từng người theo tỷ lệ khi hóa đơn có giảm giá hoặc phụ phí", () => {
    const items: BillItem[] = [
      {
        id: "item-1",
        name: "Cơm tấm",
        quantity: 1,
        unitPrice: 100000,
        totalPrice: 100000,
      },
      {
        id: "item-2",
        name: "Bún bò",
        quantity: 1,
        unitPrice: 100000,
        totalPrice: 100000,
      },
    ];
    const assignments: BillAssignments = {
      "item-1": { u1: 1 },
      "item-2": { u2: 1 },
    };

    // Tổng món 200.000đ nhưng áp mã giảm giá còn 180.000đ (giảm 10%)
    const result = calculateBillSplit(items, 180000, participants, assignments);

    expect(result.hasDiscountOrFee).toBe(true);
    expect(result.itemsSum).toBe(200000);
    expect(result.summaryList.find((p) => p.id === "u1")?.finalTotal).toBe(90000);
    expect(result.summaryList.find((p) => p.id === "u2")?.finalTotal).toBe(90000);
    expect(result.summaryList.find((p) => p.id === "u3")?.finalTotal).toBe(0);
  });

  it("thống kê chính xác các món chưa có người nhận hoặc người đã bị xóa", () => {
    const items: BillItem[] = [
      {
        id: "item-1",
        name: "Trà đào",
        quantity: 1,
        unitPrice: 35000,
        totalPrice: 35000,
      },
      {
        id: "item-2",
        name: "Nước suối",
        quantity: 1,
        unitPrice: 15000,
        totalPrice: 15000,
      },
    ];
    const assignments: BillAssignments = {
      "item-1": { u1: 1 },
      "item-2": { "deleted-user": 1 },
    };

    const result = calculateBillSplit(items, 50000, participants, assignments);

    expect(result.unassignedCount).toBe(1);
    expect(result.unassignedAmount).toBe(15000);
    expect(result.summaryList.find((p) => p.id === "u1")?.finalTotal).toBe(35000);
  });
});