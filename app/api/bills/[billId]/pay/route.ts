import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ billId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const { billId } = await params;
    const parsedBillId = Number(billId);
    if (!Number.isInteger(parsedBillId) || parsedBillId <= 0) {
      return NextResponse.json(
        { error: "Mã hóa đơn không hợp lệ." },
        { status: 400 }
      );
    }

    const currentUserId = String(session.user.id);

    const existing = await prisma.billParticipant.findFirst({
      where: { bill_id: parsedBillId, user_id: currentUserId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Bạn không có khoản nợ nào trong hóa đơn này." },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.billParticipant.updateMany({
        where: { bill_id: parsedBillId, user_id: currentUserId },
        data: { is_paid: true },
      }),
      prisma.notification.updateMany({
        where: {
          bill_id: parsedBillId,
          user_id: currentUserId,
          is_read: false,
        },
        data: { is_read: true },
      }),
    ]);

    return NextResponse.json({ ok: true, billId: parsedBillId, isPaid: true });
  } catch (error) {
    console.error("Lỗi xác nhận thanh toán:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi cập nhật thanh toán." },
      { status: 500 }
    );
  }
}