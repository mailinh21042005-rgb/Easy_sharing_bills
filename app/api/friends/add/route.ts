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
    const friendId = String(body.friend_id ?? "").trim();

    if (!friendId) {
      return NextResponse.json(
        { error: "Thiếu thông tin người cần kết bạn." },
        { status: 400 }
      );
    }

    if (friendId === currentUserId) {
      return NextResponse.json(
        { error: "Bạn không thể tự kết bạn với chính mình." },
        { status: 400 }
      );
    }

    const existing = await prisma.friend.findFirst({
      where: {
        OR: [
          { user_id: currentUserId, friend_id: friendId },
          { user_id: friendId, friend_id: currentUserId },
        ],
      },
    });

    if (existing) {
      if (existing.status === "ACCEPTED") {
        return NextResponse.json(
          { error: "Hai bạn đã là bạn bè." },
          { status: 400 }
        );
      }
      if (existing.status === "BLOCKED") {
        return NextResponse.json(
          { error: "Không thể gửi lời mời kết bạn cho người này." },
          { status: 400 }
        );
      }
      if (String(existing.user_id) === friendId) {
        return NextResponse.json(
          {
            error:
              "Người này đã gửi lời mời kết bạn cho bạn. Hãy bấm Chấp nhận hoặc Từ chối.",
          },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Bạn đã gửi lời mời kết bạn cho người này rồi." },
        { status: 400 }
      );
    }

    await prisma.friend.create({
      data: {
        user_id: currentUserId,
        friend_id: friendId,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      { message: "Đã gửi lời mời kết bạn!" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi gửi lời mời kết bạn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi gửi lời mời kết bạn." },
      { status: 500 }
    );
  }
}