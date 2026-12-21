import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  searchAndFilterGroups,
  sortByName,
  paginate,
} from "../../../../../lib/list-query";

import {
  validateGroupListQuery,
} from "../../../../../lib/list-query-validation";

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

    const { searchParams } = new URL(req.url);

    const hasListQuery =
      searchParams.has("q") ||
      searchParams.has("sort") ||
      searchParams.has("page") ||
      searchParams.has("role");

    const validation = validateGroupListQuery(searchParams);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Tham số tìm kiếm không hợp lệ." },
        { status: 400 }
      );
    }

    const memberships = await prisma.groupMember.findMany({
      where: { user_id: String(session.user.id) },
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

    // Thống kê số giao dịch và tổng tiền thật từ bảng Bills theo từng nhóm
    const groupIds = memberships.map((m) => m.group.id);
    const billStats =
      groupIds.length > 0
        ? await prisma.bill.groupBy({
            by: ["group_id"],
            where: { group_id: { in: groupIds } },
            _count: { _all: true },
            _sum: { grand_total: true },
          })
        : [];

    const billStatsMap = new Map<number, { count: number; total: number }>();
    for (const stat of billStats) {
      if (stat.group_id !== null) {
        billStatsMap.set(stat.group_id, {
          count: stat._count._all,
          total: stat._sum.grand_total ?? 0,
        });
      }
    }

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

      const stats = billStatsMap.get(membership.group.id);

      return {
        id: membership.group.id,
        name: membership.group.name,
        members,
        transaction_count: stats?.count ?? 0,
        total_amount: stats?.total ?? 0,
        hasUnread,
        role: membership.role,
      };
    });

    // tìm và lọc trước khi trả response
    if (!hasListQuery) {
      return NextResponse.json(formatted);
    }

    const { q, sort, page, role } = validation.data;

    const filtered = searchAndFilterGroups(
      formatted,
      q,
      role
    );

    const sorted = sortByName(filtered, sort);

    const result = paginate(sorted, page);

    return NextResponse.json({
      ...result,
      totalAvailable: formatted.length,
    });

  } catch (error) {
    console.error("Lỗi lấy danh sách nhóm:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải danh sách nhóm." },
      { status: 500 }
    );
  }
}