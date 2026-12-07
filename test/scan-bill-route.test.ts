import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetSession = vi.fn();

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  },
}));

vi.mock("@/lib/dal", () => ({
  requireUser: vi.fn(),
}));

import { POST } from "../app/api/scan-bill/route";

function createUploadRequest(file?: File): NextRequest {
  const formData = new FormData();
  if (file) {
    formData.append("billImage", file);
  }
  return new NextRequest("http://localhost:3000/api/scan-bill", {
    method: "POST",
    body: formData,
  });
}

describe("POST /api/scan-bill", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
    mockGetSession.mockResolvedValue({
      user: { id: "user-123", name: "Thiên Lam", ten: "Lam" },
      session: { id: "session-123" },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("trả về lỗi 401 nếu chưa đăng nhập hoặc phiên hết hạn", async () => {
    mockGetSession.mockResolvedValueOnce(null);
    const file = new File(["fake-image"], "bill.jpg", { type: "image/jpeg" });

    const res = await POST(createUploadRequest(file));
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body.error).toContain("Phiên đăng nhập");
  });

  it("trả về lỗi 500 nếu chưa cấu hình GEMINI_API_KEY", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const file = new File(["fake-image"], "bill.jpg", { type: "image/jpeg" });

    const res = await POST(createUploadRequest(file));
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.error).toContain("GEMINI_API_KEY");
  });

  it("trả về lỗi 400 nếu không có tệp ảnh hoặc sai định dạng (VD: PDF)", async () => {
    const emptyRes = await POST(createUploadRequest());
    expect(emptyRes.status).toBe(400);

    const pdfFile = new File(["%PDF-1.4"], "invoice.pdf", {
      type: "application/pdf",
    });
    const pdfRes = await POST(createUploadRequest(pdfFile));
    const pdfBody = await pdfRes.json();

    expect(pdfRes.status).toBe(400);
    expect(pdfBody.error).toContain("Định dạng ảnh không hỗ trợ");
  });

  it("trả về lỗi 400 nếu kích thước ảnh vượt quá 15 MB", async () => {
    const sixteenMB = new Uint8Array(16 * 1024 * 1024);
    const oversizedFile = new File([sixteenMB], "huge-bill.png", {
      type: "image/png",
    });

    const res = await POST(createUploadRequest(oversizedFile));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toContain("15 MB");
  });

  it("chuẩn hóa dữ liệu món hàng, tự tính unitPrice và grandTotal khi AI trả thiếu", async () => {
    const mockGeminiResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  items: [
                    {
                      name: "  Trà sữa trân châu  ",
                      quantity: 2,
                      unitPrice: 0,
                      originalPrice: 40000,
                      totalPrice: 70000,
                    },
                    {
                      name: "   ",
                      quantity: 1,
                      unitPrice: 10000,
                      totalPrice: 10000,
                    },
                  ],
                  grandTotal: 0,
                }),
              },
            ],
          },
        },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockGeminiResponse,
      })
    );

    const file = new File(["valid-image-bytes"], "receipt.webp", {
      type: "image/webp",
    });
    const res = await POST(createUploadRequest(file));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0]).toEqual({
      name: "Trà sữa trân châu",
      quantity: 2,
      unitPrice: 35000,
      originalPrice: 40000,
      totalPrice: 70000,
    });
    expect(body.data.grandTotal).toBe(70000);
  });

  it("giữ nguyên grandTotal trên hóa đơn khi hóa đơn có thuế hoặc phụ phí", async () => {
    const mockGeminiResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  items: [
                    {
                      name: "Cơm gà xối mỡ",
                      quantity: 2,
                      unitPrice: 50000,
                      totalPrice: 100000,
                    },
                  ],
                  grandTotal: 108000,
                }),
              },
            ],
          },
        },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockGeminiResponse,
      })
    );

    const file = new File(["valid-image-bytes"], "receipt-with-tax.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(createUploadRequest(file));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.grandTotal).toBe(108000);
  });

  it("trả về lỗi 502 khi Gemini API phản hồi lỗi", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: { message: "Quota exceeded for gemini-3.5-flash-lite" },
        }),
      })
    );

    const file = new File(["valid-image-bytes"], "receipt.jpg", {
      type: "image/jpeg",
    });
    const res = await POST(createUploadRequest(file));
    const body = await res.json();

    expect(res.status).toBe(502);
    expect(body.error).toContain("Quota exceeded");
  });
});