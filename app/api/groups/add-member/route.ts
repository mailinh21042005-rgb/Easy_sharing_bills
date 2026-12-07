import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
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
        { error: "Dữ liệu nhóm hoặc thành viên không hợp lệ." },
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

    if (!requester) {
      return NextResponse.json(
        { error: "Bạn không phải thành viên của nhóm này." },
        { status: 403 }
      );
    }

    const existing = await prisma.groupMember.findUnique({
      where: {
        group_id_user_id: {
          group_id: groupId,
          user_id: targetUserId,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Người dùng này đã ở trong nhóm!" },
        { status: 400 }
      );
    }

    await prisma.groupMember.create({
      data: {
        group_id: groupId,
        user_id: targetUserId,
        role: "MEMBER",
      },
    });

    return NextResponse.json(
      { message: "Đã thêm thành viên vào nhóm!" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi thêm thành viên:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi thêm thành viên." },
      { status: 500 }
    );
  }
}