import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

interface ParsedBillItem {
  name: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number | null;
  totalPrice: number;
}

interface ParsedBillResponse {
  items: ParsedBillItem[];
  grandTotal: number;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB
const GEMINI_MODEL = "gemini-3.5-flash-lite";

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." },
        { status: 401 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Chưa cấu hình GEMINI_API_KEY trong tệp .env." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("billImage");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Vui lòng tải lên tệp hình ảnh hóa đơn hợp lệ." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Định dạng ảnh không hỗ trợ. Hãy dùng JPG, PNG, WEBP hoặc HEIC." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Kích thước ảnh vượt quá 15 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Image = Buffer.from(arrayBuffer).toString("base64");

    const prompt = `Bạn là hệ thống trích xuất dữ liệu hóa đơn mua hàng / ăn uống tại Việt Nam.
Hãy phân tích hình ảnh hóa đơn và trích xuất chính xác:
1. Danh sách tất cả các món hàng / sản phẩm (items):
   - name: Tên món hàng rõ ràng, đầy đủ.
   - quantity: Số lượng (mặc định 1 nếu hóa đơn không ghi rõ).
   - unitPrice: Đơn giá của 1 sản phẩm (số nguyên VNĐ, bỏ dấu chấm/phẩy).
   - originalPrice: Giá gốc trước giảm giá của 1 sản phẩm (nếu có gạch ngang hoặc ghi giá cũ, ngược lại để null).
   - totalPrice: Thành tiền của dòng món hàng đó (số nguyên VNĐ).
2. grandTotal: Tổng tiền thanh toán cuối cùng trên hóa đơn (sau giảm giá, VAT, phí dịch vụ nếu có; số nguyên VNĐ). Nếu hóa đơn không ghi dòng tổng cộng, hãy tự cộng tổng thành tiền các món.

Lưu ý: Không đưa các dòng tiêu đề, mã giảm giá, tiền thừa, VAT hay tổng cộng vào mảng items.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: file.type,
                    data: base64Image,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                items: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      name: { type: "STRING" },
                      quantity: { type: "NUMBER" },
                      unitPrice: { type: "NUMBER" },
                      originalPrice: { type: "NUMBER", nullable: true },
                      totalPrice: { type: "NUMBER" },
                    },
                    required: ["name", "quantity", "unitPrice", "totalPrice"],
                  },
                },
                grandTotal: { type: "NUMBER" },
              },
              required: ["items", "grandTotal"],
            },
          },
        }),
      }
    );

    const geminiPayload = await geminiRes.json();

    if (!geminiRes.ok) {
      const apiMsg =
        geminiPayload?.error?.message || "Lỗi khi gọi Gemini API để quét hóa đơn.";
      return NextResponse.json({ error: apiMsg }, { status: 502 });
    }

    const rawText: string | undefined =
      geminiPayload?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(
        { error: "AI không trả về nội dung nhận diện. Vui lòng thử lại." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as ParsedBillResponse;

    const sanitizedItems: ParsedBillItem[] = Array.isArray(parsed.items)
      ? parsed.items
          .filter((item) => item && typeof item.name === "string" && item.name.trim() !== "")
          .map((item) => {
            const quantity = Math.max(1, Number(item.quantity) || 1);
            const totalPrice = Math.max(0, Math.round(Number(item.totalPrice) || 0));
            const unitPrice =
              Math.max(0, Math.round(Number(item.unitPrice) || 0)) ||
              Math.round(totalPrice / quantity);
            const originalPrice =
              item.originalPrice && Number(item.originalPrice) > unitPrice
                ? Math.round(Number(item.originalPrice))
                : null;

            return {
              name: item.name.trim(),
              quantity,
              unitPrice,
              originalPrice,
              totalPrice: totalPrice || unitPrice * quantity,
            };
          })
      : [];

    const itemsSum = sanitizedItems.reduce((sum, it) => sum + it.totalPrice, 0);
    const grandTotal =
      Math.max(0, Math.round(Number(parsed.grandTotal) || 0)) || itemsSum;

    return NextResponse.json({
      data: {
        items: sanitizedItems,
        grandTotal,
      },
    });
  } catch (error) {
    console.error("Scan bill API error:", error);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi máy chủ khi xử lý hóa đơn." },
      { status: 500 }
    );
  }
}