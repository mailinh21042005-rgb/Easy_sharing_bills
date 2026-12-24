import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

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

    const thirtyDaysAgo = new Date(Date.now() - THIRTY_DAYS_MS);

    const notifications = await prisma.friend.findMany({
      where: {
        friend_id: userId,
        status: { in: ["PENDING", "ACCEPTED"] },
        created_at: { gte: thirtyDaysAgo },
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

    const formatted = notifications.map((item) => ({
      sender_id: item.user_id,
      hodem: item.user.hodem,
      tenlot: item.user.tenlot,
      ten: item.user.ten || item.user.name || "Người dùng",
      avatar: item.user.avatar ?? item.user.image ?? null,
      status: item.status,
      created_at: item.created_at.toISOString(),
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