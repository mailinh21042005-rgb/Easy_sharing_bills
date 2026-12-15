import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({
        hasUnreadNotifications: false,
        hasUnreadGroups: false,
      });
    }

    const userId = String(session.user.id);

    const [pendingCount, memberships] = await Promise.all([
      prisma.friend.count({
        where: {
          friend_id: userId,
          status: "PENDING",
        },
      }),
      prisma.groupMember.findMany({
        where: { user_id: userId },
        select: {
          last_read_at: true,
          group: {
            select: {
              messages: {
                orderBy: [{ created_at: "desc" }, { id: "desc" }],
                take: 1,
                select: {
                  user_id: true,
                  created_at: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const hasUnreadGroups = memberships.some((m) => {
      const latest = m.group.messages[0];
      if (!latest) return false;
      if (String(latest.user_id) === userId) return false;
      return !m.last_read_at || latest.created_at > m.last_read_at;
    });

    return NextResponse.json({
      hasUnreadNotifications: pendingCount > 0,
      hasUnreadGroups,
    });
  } catch (error) {
    console.error("Lỗi kiểm tra chấm thông báo:", error);
    return NextResponse.json({
      hasUnreadNotifications: false,
      hasUnreadGroups: false,
    });
  }
}