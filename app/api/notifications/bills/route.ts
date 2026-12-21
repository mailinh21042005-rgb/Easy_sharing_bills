import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dispatchDueBillReminders } from "@/lib/bill-notifications";

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const currentUserId = String(session.user.id);

    // Kiểm tra và phát sinh nhắc due_date (nếu có) trước khi trả danh sách
    try {
      await dispatchDueBillReminders(currentUserId);
    } catch (reminderError) {
      console.error("Lỗi kiểm tra nhắc hạn hóa đơn:", reminderError);
    }

    const notifications = await prisma.notification.findMany({
      where: { user_id: currentUserId },
      include: {
        group: { select: { name: true } },
        bill: {
          select: {
            participants: {
              where: { user_id: currentUserId },
              select: { is_paid: true },
            },
          },
        },
      },
      orderBy: { created_at: "desc" },
      take: 50,
    });

    const formatted = notifications.map((item) => {
      const myRows = item.bill?.participants ?? [];
      const isPaid = myRows.length > 0 && myRows.every((p) => p.is_paid);

      return {
        id: item.id,
        type: item.type,
        title: item.title,
        message: item.message,
        amount: item.amount,
        dueDate: item.due_date ? item.due_date.toISOString() : null,
        isRead: item.is_read,
        createdAt: item.created_at.toISOString(),
        billId: item.bill_id,
        groupId: item.group_id,
        groupName: item.group?.name ?? null,
        isPaid,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi tải thông báo hóa đơn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải thông báo hóa đơn." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const currentUserId = String(session.user.id);
    const body = await req.json().catch(() => ({}));

    if (body.markAllRead === true) {
      const result = await prisma.notification.updateMany({
        where: { user_id: currentUserId, is_read: false },
        data: { is_read: true },
      });
      return NextResponse.json({ ok: true, updated: result.count });
    }

    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Mã thông báo không hợp lệ." },
        { status: 400 }
      );
    }

    const result = await prisma.notification.updateMany({
      where: { id, user_id: currentUserId },
      data: { is_read: true },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy thông báo." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, updated: result.count });
  } catch (error) {
    console.error("Lỗi cập nhật trạng thái thông báo:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi cập nhật thông báo." },
      { status: 500 }
    );
  }
}