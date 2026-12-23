import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emitUserRemovedFromGroup } from "@/lib/chat-events";

export async function DELETE(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const currentUserId = String(session.user.id);
    const body = await req.json();
    const groupId = Number(body.group_id);
    const targetUserId = String(body.user_id ?? "").trim();

    if (!Number.isInteger(groupId) || !targetUserId) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const requester = await prisma.groupMember.findUnique({
      where: {
        group_id_user_id: {
          group_id: groupId,
          user_id: currentUserId,
        },
      },
    });

    if (!requester || requester.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ trưởng nhóm mới có quyền xóa thành viên." },
        { status: 403 }
      );
    }

    if (targetUserId === currentUserId) {
      return NextResponse.json(
        { error: "Không thể tự xóa trưởng nhóm." },
        { status: 400 }
      );
    }

    await prisma.groupMember.deleteMany({
      where: {
        group_id: groupId,
        user_id: targetUserId,
      },
    });

    // Ngắt ngay luồng SSE chat nếu người bị xóa đang mở khung chat nhóm
    emitUserRemovedFromGroup(
      groupId,
      targetUserId,
      "Bạn đã bị trưởng nhóm xóa khỏi nhóm."
    );

    return NextResponse.json({ message: "Đã xóa thành viên khỏi nhóm!" });
  } catch (error) {
    console.error("Lỗi xóa thành viên:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi xóa thành viên." },
      { status: 500 }
    );
  }
}