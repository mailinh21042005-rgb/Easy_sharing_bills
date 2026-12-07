import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const receiverId = String(session.user.id);
    const body = await req.json();
    const senderId = String(body.sender_id ?? "").trim();
    const action = body.action;

    if (!senderId || (action !== "accepted" && action !== "rejected")) {
      return NextResponse.json(
        { error: "Yêu cầu không hợp lệ." },
        { status: 400 }
      );
    }

    const pendingRequest = await prisma.friend.findUnique({
      where: {
        user_id_friend_id: {
          user_id: senderId,
          friend_id: receiverId,
        },
      },
    });

    if (!pendingRequest || pendingRequest.status !== "PENDING") {
      return NextResponse.json(
        { error: "Không tìm thấy lời mời kết bạn đang chờ." },
        { status: 404 }
      );
    }

    if (action === "accepted") {
      await prisma.$transaction([
        prisma.friend.update({
          where: {
            user_id_friend_id: {
              user_id: senderId,
              friend_id: receiverId,
            },
          },
          data: { status: "ACCEPTED" },
        }),
        prisma.friend.upsert({
          where: {
            user_id_friend_id: {
              user_id: receiverId,
              friend_id: senderId,
            },
          },
          update: { status: "ACCEPTED" },
          create: {
            user_id: receiverId,
            friend_id: senderId,
            status: "ACCEPTED",
          },
        }),
      ]);

      return NextResponse.json({ message: "Đã chấp nhận kết bạn!" });
    }

    await prisma.friend.delete({
      where: {
        user_id_friend_id: {
          user_id: senderId,
          friend_id: receiverId,
        },
      },
    });

    return NextResponse.json({ message: "Đã từ chối lời mời kết bạn!" });
  } catch (error) {
    console.error("Lỗi phản hồi lời mời kết bạn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi xử lý lời mời kết bạn." },
      { status: 500 }
    );
  }
}