import { describe, expect, it } from "vitest";
import {
  BillItem,
  Participant,
  calculateBillSplit,
  calculateExtraDiscountAmount,
  formatVND,
} from "../components/scan-bill/types";

describe("formatVND", () => {
  it("định dạng số tiền sang chuẩn VNĐ", () => {
    expect(formatVND(50000)).toBe("₫50.000");
    expect(formatVND(0)).toBe("₫0");
  });
});

describe("calculateExtraDiscountAmount", () => {
  it("tính đúng số tiền giảm giá ngoài lề theo VNĐ và theo %", () => {
    expect(
      calculateExtraDiscountAmount(108000, { type: "amount", value: 20000 })
    ).toBe(20000);
    expect(
      calculateExtraDiscountAmount(108000, { type: "amount", value: 150000 })
    ).toBe(108000);
    expect(
      calculateExtraDiscountAmount(100000, { type: "percent", value: 15 })
    ).toBe(15000);
    expect(
      calculateExtraDiscountAmount(100000, { type: "percent", value: 120 })
    ).toBe(100000);
    expect(calculateExtraDiscountAmount(100000)).toBe(0);
  });
});

describe("calculateBillSplit", () => {
  const sampleItems: BillItem[] = [
    {
      id: "item-1",
      name: "Cơm tấm",
      quantity: 1,
      unitPrice: 60000,
      totalPrice: 60000,
    },
    {
      id: "item-2",
      name: "Trà đào",
      quantity: 2,
      unitPrice: 20000,
      totalPrice: 40000,
    },
  ];

  const participants: Participant[] = [
    { id: "u1", name: "Lam" },
    { id: "u2", name: "Linh" },
  ];

  it("chia tiền theo khẩu phần không đều (số nguyên và thập phân)", () => {
    const result = calculateBillSplit(sampleItems, 100000, participants, {
      "item-1": { u1: 1 },
      "item-2": { u1: 0.5, u2: 1.5 },
    });

    expect(result.hasDiscountOrFee).toBe(false);
    expect(result.unassignedCount).toBe(0);
    expect(result.summaryList[0].finalTotal).toBe(70000); // 60k + 10k
    expect(result.summaryList[1].finalTotal).toBe(30000); // 30k
  });

  it("giữ nguyên phụ phí/thuế có sẵn trên hóa đơn và áp dụng thêm giảm giá ngoài lề", () => {
    // Tổng món = 100.000đ, tổng trên hóa đơn = 108.000đ, giảm giá ngoài lề = 20.000đ -> còn 88.000đ
    const baseBillTotal = 108000;
    const extraDiscount = calculateExtraDiscountAmount(baseBillTotal, {
      type: "amount",
      value: 20000,
    });
    const finalTotal = baseBillTotal - extraDiscount; // 88.000

    const result = calculateBillSplit(sampleItems, finalTotal, participants, {
      "item-1": { u1: 1 },
      "item-2": { u2: 1 },
    });

    expect(result.hasDiscountOrFee).toBe(true);
    expect(result.summaryList[0].finalTotal).toBe(52800); // 60k * 0.88
    expect(result.summaryList[1].finalTotal).toBe(35200); // 40k * 0.88
  });

  it("xử lý đúng khi giảm giá ngoài lề 100% (finalTotal = 0)", () => {
    const result = calculateBillSplit(sampleItems, 0, participants, {
      "item-1": { u1: 1 },
      "item-2": { u2: 1 },
    });

    expect(result.hasDiscountOrFee).toBe(true);
    expect(result.summaryList[0].finalTotal).toBe(0);
    expect(result.summaryList[1].finalTotal).toBe(0);
  });

  it("đếm đúng số món và tổng tiền chưa được phân chia", () => {
    const result = calculateBillSplit(sampleItems, 100000, participants, {
      "item-1": { u1: 1 },
    });

    expect(result.unassignedCount).toBe(1);
    expect(result.unassignedAmount).toBe(40000);
  });
});