import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const { groupId: rawGroupId } = await params;
    const groupId = Number(rawGroupId);

    if (!Number.isInteger(groupId)) {
      return NextResponse.json(
        { error: "Mã nhóm không hợp lệ." },
        { status: 400 }
      );
    }

    const requester = await prisma.groupMember.findUnique({
      where: {
        group_id_user_id: {
          group_id: groupId,
          user_id: String(session.user.id),
        },
      },
    });

    if (!requester) {
      return NextResponse.json(
        { error: "Bạn không phải thành viên của nhóm này." },
        { status: 403 }
      );
    }

    const members = await prisma.groupMember.findMany({
      where: { group_id: groupId },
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
      orderBy: { joined_at: "asc" },
    });

    const formatted = members.map((m) => {
      const fullName =
        [m.user.hodem, m.user.tenlot, m.user.ten].filter(Boolean).join(" ") ||
        m.user.name ||
        "Thành viên";

      return {
        id: m.user.id,
        name: fullName,
        role: m.role,
        avatar: m.user.avatar ?? m.user.image ?? null,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi lấy danh sách thành viên nhóm:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải danh sách thành viên." },
      { status: 500 }
    );
  }
}