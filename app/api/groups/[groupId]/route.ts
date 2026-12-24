import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { emitUserRemovedFromGroup } from "@/lib/chat-events";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const { groupId: rawGroupId } = await params;
    const groupId = Number(rawGroupId);

    if (!Number.isInteger(groupId)) {
      return NextResponse.json(
        { error: "Mã nhóm không hợp lệ." },
        { status: 400 }
      );
    }

    const requester = await prisma.groupMember.findUnique({
      where: {
        group_id_user_id: {
          group_id: groupId,
          user_id: String(session.user.id),
        },
      },
    });

    if (!requester || requester.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ trưởng nhóm mới có quyền giải tán nhóm." },
        { status: 403 }
      );
    }

    const members = await prisma.groupMember.findMany({
      where: { group_id: groupId },
      select: { user_id: true },
    });

    await prisma.group.delete({
      where: { id: groupId },
    });

    for (const member of members) {
      emitUserRemovedFromGroup(
        groupId,
        member.user_id,
        "Nhóm này đã bị trưởng nhóm giải tán."
      );
    }

    return NextResponse.json({ message: "Đã giải tán nhóm thành công!" });
  } catch (error) {
    console.error("Lỗi giải tán nhóm:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi giải tán nhóm." },
      { status: 500 }
    );
  }
}