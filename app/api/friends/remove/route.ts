import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    const friendId = String(body.friend_id ?? "").trim();

    if (!friendId) {
      return NextResponse.json(
        { error: "Thiếu thông tin bạn bè cần xóa." },
        { status: 400 }
      );
    }

    await prisma.friend.deleteMany({
      where: {
        OR: [
          { user_id: currentUserId, friend_id: friendId },
          { user_id: friendId, friend_id: currentUserId },
        ],
      },
    });

    return NextResponse.json({ message: "Đã hủy kết bạn thành công!" });
  } catch (error) {
    console.error("Lỗi hủy kết bạn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi hủy kết bạn." },
      { status: 500 }
    );
  }
}