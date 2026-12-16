import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  searchFriends,
  sortByName,
  paginate,
} from "../../../../lib/list-query";

import {
  validateListQuery,
} from "../../../../lib/list-query-validation";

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
        { error: "Không có quyền truy cập danh sách bạn bè này." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);

    const hasListQuery =
      searchParams.has("q") ||
      searchParams.has("sort") ||
      searchParams.has("page");

    const validation = validateListQuery(searchParams);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Tham số tìm kiếm không hợp lệ." },
        { status: 400 }
      );
    }

    const friendships = await prisma.friend.findMany({
      where: {
        user_id: String(session.user.id),
        status: "ACCEPTED",
      },
      include: {
        friend: {
          select: {
            id: true,
            hodem: true,
            tenlot: true,
            ten: true,
            name: true,
            username: true,
            avatar: true,
            image: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    const formatted = friendships.map(({ friend }) => {
      const fullName =
        [friend.hodem, friend.tenlot, friend.ten].filter(Boolean).join(" ") ||
        friend.name ||
        friend.username ||
        "Người dùng";

      return {
        id: friend.id,
        name: fullName,
        username: friend.username,
        avatar: friend.avatar ?? friend.image ?? null,
      };
    });

    if (!hasListQuery) {
      return NextResponse.json(formatted);
    }

    const { q, sort, page } = validation.data;

    const searched = searchFriends(formatted, q);

    const sorted = sortByName(searched, sort);

    const result = paginate(sorted, page);

    return NextResponse.json({
      ...result,
      totalAvailable: formatted.length,
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách bạn bè:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải danh sách bạn bè." },
      { status: 500 }
    );
  }
}