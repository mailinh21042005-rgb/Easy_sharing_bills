import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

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

    // Chỉ trả về số điện thoại nếu người dùng thực sự tìm bằng đúng số điện thoại đó
    const normalizedPhone = user.dienthoai?.trim() ?? null;
    const matchedByPhone = Boolean(
      normalizedPhone && normalizedPhone === rawQuery
    );

    return NextResponse.json({
      id: user.id,
      hodem: user.hodem,
      tenlot: user.tenlot,
      ten: user.ten,
      name: user.name,
      username: user.username,
      dienthoai: matchedByPhone ? normalizedPhone : null,
      avatar: user.avatar ?? user.image ?? null,
    });
  } catch (error) {
    console.error("Lỗi tìm kiếm người dùng:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tìm kiếm người dùng." },
      { status: 500 }
    );
  }
}