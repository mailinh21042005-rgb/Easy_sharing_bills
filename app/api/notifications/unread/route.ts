import { NextResponse } from "next/server";
import { requireReputationApiUser } from "@/lib/reputation-session";
import { reputationAlertScope } from "@/lib/reputation-alerts";
import { prisma } from "@/lib/prisma";
import { dispatchDueBillReminders } from "@/lib/bill-notifications";

export async function GET(req: Request) {
  try {
    const session = await requireReputationApiUser(req);
    if (!session.ok) {
      return NextResponse.json({
        hasUnreadNotifications: false,
        hasUnreadGroups: false,
      });
    }

    const userId = session.userId;

    // Chạy trước Promise.all để nếu vừa tạo nhắc hạn due_date thì count nhận ngay trong lần gọi này
    try {
      await dispatchDueBillReminders(userId);
    } catch (reminderError) {
      console.error("Lỗi kiểm tra nhắc hạn hóa đơn:", reminderError);
    }

    const [pendingCount, memberships, unreadBillCount, reputationCount] = await Promise.all([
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
      prisma.notification.count({
        where: {
          user_id: userId,
          is_read: false,
        },
      }),
      prisma.reputationAlert.count({
        where: { ...reputationAlertScope(userId), read_at: null },
      }),
    ]);

    const hasUnreadGroups = memberships.some((m) => {
      const latest = m.group.messages[0];
      if (!latest) return false;
      if (String(latest.user_id) === userId) return false;
      return !m.last_read_at || latest.created_at > m.last_read_at;
    });

    return NextResponse.json({
      hasUnreadNotifications:
        pendingCount > 0 || unreadBillCount > 0 || reputationCount > 0,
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