import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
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

    const latestMessage = await prisma.chatMessage.findFirst({
      where: { group_id: groupId },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      select: { created_at: true },
    });

    const now = new Date();
    const readAt =
      latestMessage && latestMessage.created_at > now
        ? latestMessage.created_at
        : now;

    await prisma.groupMember.updateMany({
      where: {
        group_id: groupId,
        user_id: String(session.user.id),
      },
      data: { last_read_at: readAt },
    });

    return NextResponse.json({ message: "Đã cập nhật trạng thái đọc." });
  } catch (error) {
    console.error("Lỗi cập nhật trạng thái đọc:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi cập nhật trạng thái đọc." },
      { status: 500 }
    );
  }
}