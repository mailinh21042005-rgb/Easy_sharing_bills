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
        { error: "Không có quyền truy cập danh sách nhóm này." },
        { status: 403 }
      );
    }

    const memberships = await prisma.groupMember.findMany({
      where: { user_id: userId },
      include: {
        group: {
          include: {
            members: {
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
            },
            messages: {
              orderBy: [{ created_at: "desc" }, { id: "desc" }],
              take: 1,
              select: {
                created_at: true,
                user_id: true,
              },
            },
          },
        },
      },
      orderBy: { joined_at: "desc" },
    });

    const formatted = memberships.map((membership) => {
      const latestMessage = membership.group.messages[0] ?? null;
      const isLastSenderMe = latestMessage
        ? String(latestMessage.user_id) === userId
        : false;

      // Chỉ báo chưa đọc (đỏ) khi tin cuối KHÔNG phải do mình gửi và mới hơn last_read_at
      const hasUnread = Boolean(
        latestMessage &&
          !isLastSenderMe &&
          (!membership.last_read_at ||
            latestMessage.created_at > membership.last_read_at)
      );

      const members = membership.group.members.map(({ user }) => {
        const displayName =
          user.ten ||
          user.name ||
          [user.hodem, user.tenlot].filter(Boolean).join(" ") ||
          "?";
        return {
          name: displayName,
          avatar: user.avatar ?? user.image ?? null,
        };
      });

      return {
        id: membership.group.id,
        name: membership.group.name,
        members,
        transaction_count: 0,
        total_amount: 0,
        hasUnread,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi lấy danh sách nhóm:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải danh sách nhóm." },
      { status: 500 }
    );
  }
}