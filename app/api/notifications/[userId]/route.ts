import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const { userId } = await params;
    if (String(session.user.id) !== userId) {
      return NextResponse.json(
        { error: "Không có quyền xem thông báo này." },
        { status: 403 }
      );
    }

    const pendingRequests = await prisma.friend.findMany({
      where: {
        friend_id: userId,
        status: "PENDING",
      },
      include: {
        user: {
          select: {
            id: true,
            hodem: true,
            tenlot: true,
            ten: true,
            name: true,
            avatar: true,
            image: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    const formatted = pendingRequests.map((item) => ({
      sender_id: item.user_id,
      hodem: item.user.hodem,
      tenlot: item.user.tenlot,
      ten: item.user.ten || item.user.name || "Người dùng",
      avatar: item.user.avatar ?? item.user.image ?? null,
      created_at: item.created_at,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi tải thông báo:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải thông báo." },
      { status: 500 }
    );
  }
}