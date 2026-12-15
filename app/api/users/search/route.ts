import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type FriendRelationship =
  | "NONE"
  | "SENT"
  | "RECEIVED"
  | "FRIENDS"
  | "BLOCKED";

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
    const rawQuery = String(body.searchQuery ?? body.dienthoai ?? "").trim();

    if (!rawQuery) {
      return NextResponse.json(
        { error: "Vui lòng nhập số điện thoại hoặc username." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: rawQuery }, { dienthoai: rawQuery }],
      },
      select: {
        id: true,
        hodem: true,
        tenlot: true,
        ten: true,
        name: true,
        username: true,
        dienthoai: true,
        avatar: true,
        image: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy người dùng với SĐT hoặc username này." },
        { status: 404 }
      );
    }

    const targetId = String(user.id);
    if (targetId === currentUserId) {
      return NextResponse.json(
        { error: "Bạn không thể tự kết bạn với chính mình." },
        { status: 400 }
      );
    }

    // Kiểm tra quan hệ bạn bè ở cả 2 chiều
    const records = await prisma.friend.findMany({
      where: {
        OR: [
          { user_id: currentUserId, friend_id: targetId },
          { user_id: targetId, friend_id: currentUserId },
        ],
      },
      select: {
        user_id: true,
        friend_id: true,
        status: true,
      },
    });

    let relationship: FriendRelationship = "NONE";

    if (records.some((r) => r.status === "ACCEPTED")) {
      relationship = "FRIENDS";
    } else if (records.some((r) => r.status === "BLOCKED")) {
      relationship = "BLOCKED";
    } else {
      const pending = records.find((r) => r.status === "PENDING");
      if (pending) {
        relationship =
          String(pending.user_id) === currentUserId ? "SENT" : "RECEIVED";
      }
    }

    return NextResponse.json({
      ...user,
      avatar: user.avatar ?? user.image ?? null,
      relationship,
    });
  } catch (error) {
    console.error("Lỗi tìm kiếm người dùng:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tìm kiếm người dùng." },
      { status: 500 }
    );
  }
}