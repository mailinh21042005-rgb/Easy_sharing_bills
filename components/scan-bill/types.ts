export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number | null;
  totalPrice: number;
}

export type DiscountType = "amount" | "percent";

export interface ExtraDiscount {
  type: DiscountType;
  value: number;
}

export interface ParsedBillData {
  items: BillItem[];
  grandTotal: number;
}

export interface Participant {
  id: string;
  name: string;
  /** User.id trong DB nếu là thành viên nhóm hoặc tài khoản đăng nhập; null nếu thêm thủ công */
  userId?: string | null;
  avatar?: string | null;
  role?: string | null;
}

export interface GroupOption {
  id: number;
  name: string;
  memberCount: number;
  role?: string;
}

/** Lưu số khẩu phần của từng người cho mỗi món: { [itemId]: { [memberId]: portion } } */
export type BillAssignments = Record<string, Record<string, number>>;

export interface SplitDetail {
  name: string;
  amount: number;
  sharedWith: number;
  portion: number;
  totalPortions: number;
}

export interface PersonSummary extends Participant {
  rawTotal: number;
  finalTotal: number;
  details: SplitDetail[];
}

export interface SplitCalculationResult {
  summaryList: PersonSummary[];
  unassignedCount: number;
  unassignedAmount: number;
  hasDiscountOrFee: boolean;
  itemsSum: number;
}

export function formatVND(amount: number): string {
  return `₫${Math.round(amount).toLocaleString("vi-VN")}`;
}

export function getLocalDateInputValue(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDueDateVN(dateStr: string): string {
  if (!dateStr) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("vi-VN");
}

export function calculateExtraDiscountAmount(
  baseTotal: number,
  discount?: ExtraDiscount
): number {
  if (!discount || baseTotal <= 0) return 0;
  const rawValue = Number(discount.value) || 0;
  if (rawValue <= 0) return 0;

  if (discount.type === "percent") {
    const clampedPercent = Math.min(100, Math.max(0, rawValue));
    return Math.round((baseTotal * clampedPercent) / 100);
  }

  return Math.min(baseTotal, Math.max(0, Math.round(rawValue)));
}

export async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDimension = 1600;
      let { width, height } = img;

      if (
        width <= maxDimension &&
        height <= maxDimension &&
        file.size <= 1.5 * 1024 * 1024
      ) {
        resolve(file);
        return;
      }

      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const compressedName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], compressedName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function calculateBillSplit(
  items: BillItem[],
  grandTotal: number,
  participants: Participant[],
  assignments: BillAssignments
): SplitCalculationResult {
  const itemsSum = items.reduce(
    (sum, it) => sum + (Number(it.totalPrice) || 0),
    0
  );
  const safeGrandTotal = Math.max(0, Number(grandTotal) || 0);
  const hasDiscountOrFee = itemsSum > 0 && safeGrandTotal !== itemsSum;
  const adjustmentRatio = hasDiscountOrFee ? safeGrandTotal / itemsSum : 1;

  const personMap: Record<string, PersonSummary> = {};
  participants.forEach((p) => {
    personMap[p.id] = {
      ...p,
      rawTotal: 0,
      finalTotal: 0,
      details: [],
    };
  });

  let unassignedCount = 0;
  let unassignedAmount = 0;

  items.forEach((item) => {
    const price = Number(item.totalPrice) || 0;
    const itemPortions = assignments[item.id] || {};

    const activeEntries = participants
      .map((p) => ({
        id: p.id,
        portion: Number(itemPortions[p.id]) || 0,
      }))
      .filter((entry) => entry.portion > 0);

    if (activeEntries.length === 0) {
      unassignedCount += 1;
      unassignedAmount += price;
      return;
    }

    const totalPortions = activeEntries.reduce(
      (sum, entry) => sum + entry.portion,
      0
    );

    activeEntries.forEach(({ id: pid, portion }) => {
      const shareAmount = price * (portion / totalPortions);
      personMap[pid].rawTotal += shareAmount;
      personMap[pid].details.push({
        name: item.name,
        amount: Math.round(shareAmount * adjustmentRatio),
        sharedWith: activeEntries.length,
        portion,
        totalPortions: Math.round(totalPortions * 100) / 100,
      });
    });
  });

  const summaryList = participants.map((p) => {
    const entry = personMap[p.id];
    return {
      ...entry,
      finalTotal: Math.round(entry.rawTotal * adjustmentRatio),
    };
  });

  return {
    summaryList,
    unassignedCount,
    unassignedAmount,
    hasDiscountOrFee,
    itemsSum,
  };
}