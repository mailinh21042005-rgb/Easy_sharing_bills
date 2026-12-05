export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number | null;
  totalPrice: number;
}

export interface ParsedBillData {
  items: BillItem[];
  grandTotal: number;
}

export interface Participant {
  id: string;
  name: string;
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