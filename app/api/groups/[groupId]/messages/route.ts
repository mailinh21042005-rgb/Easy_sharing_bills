import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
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

    if (!requester) {
      return NextResponse.json(
        { error: "Bạn không phải thành viên của nhóm này." },
        { status: 403 }
      );
    }

    const messages = await prisma.chatMessage.findMany({
      where: { group_id: groupId },
      include: {
        user: {
          select: {
            hodem: true,
            tenlot: true,
            ten: true,
            name: true,
            avatar: true,
            image: true,
          },
        },
      },
      orderBy: { created_at: "asc" },
    });

    const formatted = messages.map((msg) => ({
      id: msg.id,
      group_id: msg.group_id,
      user_id: msg.user_id,
      sender:
        msg.user.ten ||
        msg.user.name ||
        [msg.user.hodem, msg.user.tenlot].filter(Boolean).join(" ") ||
        "Thành viên",
      text: msg.message,
      created_at: msg.created_at,
      avatar: msg.user.avatar ?? msg.user.image ?? null,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi tải lịch sử tin nhắn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải lịch sử tin nhắn." },
      { status: 500 }
    );
  }
}