import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { confirmBillPayment } from "@/lib/bill-payment";
import { requireReputationApiUser } from "@/lib/reputation-session";

const billIdSchema = z.coerce.number().int().positive().max(2147483647);

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ billId: string }> }
) {
  try {
    const session = await requireReputationApiUser(req);
    if (!session.ok) {
      return NextResponse.json({ error: session.error }, { status: session.status });
    }

    const { billId } = await params;
    const parsed = billIdSchema.safeParse(billId);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Mã hóa đơn không hợp lệ." },
        { status: 400 }
      );
    }

    const result = await confirmBillPayment(prisma, parsed.data, session.userId);
    if (!result.found) {
      return NextResponse.json(
        { error: "Bạn không có khoản nợ nào trong hóa đơn này." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, billId: parsed.data, isPaid: true });
  } catch (error) {
    console.error("Lỗi xác nhận thanh toán:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi cập nhật thanh toán." },
      { status: 500 }
    );
  }
}
