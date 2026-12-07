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

    const createdBy = String(session.user.id);
    const body = await req.json();
    const groupName = String(body.group_name ?? "").trim();

    if (!groupName) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên nhóm." },
        { status: 400 }
      );
    }

    const group = await prisma.group.create({
      data: {
        name: groupName,
        created_by: createdBy,
        members: {
          create: {
            user_id: createdBy,
            role: "ADMIN",
            last_read_at: new Date(),
          },
        },
      },
    });

    return NextResponse.json(
      { message: "Tạo nhóm thành công!", groupId: group.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi tạo nhóm:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tạo nhóm." },
      { status: 500 }
    );
  }
}