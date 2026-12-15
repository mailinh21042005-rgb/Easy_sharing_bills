import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  emitGroupMessage,
  type RealtimeChatMessage,
} from "@/lib/chat-events";

function formatSenderName(user: {
  hodem: string | null;
  tenlot: string | null;
  ten: string | null;
  name: string | null;
}) {
  return (
    user.ten ||
    user.name ||
    [user.hodem, user.tenlot].filter(Boolean).join(" ") ||
    "Thành viên"
  );
}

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

    const url = new URL(req.url);
    const afterIdParam = Number(url.searchParams.get("afterId") || "0");
    const afterId =
      Number.isInteger(afterIdParam) && afterIdParam > 0 ? afterIdParam : 0;

    const messages = await prisma.chatMessage.findMany({
      where: {
        group_id: groupId,
        ...(afterId > 0 ? { id: { gt: afterId } } : {}),
      },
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
      orderBy: { created_at: "asc" },
    });

    const formatted: RealtimeChatMessage[] = messages.map((msg) => ({
      id: msg.id,
      group_id: msg.group_id,
      user_id: msg.user_id,
      sender: formatSenderName(msg.user),
      text: msg.message,
      created_at: msg.created_at.toISOString(),
      avatar: msg.user.avatar ?? msg.user.image ?? null,
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi tải lịch sử tin nhắn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải lịch sử tin nhắn." },
      { status: 500 }
    );
  }
}

export async function POST(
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

    const currentUserId = String(session.user.id);

    const requester = await prisma.groupMember.findUnique({
      where: {
        group_id_user_id: {
          group_id: groupId,
          user_id: currentUserId,
        },
      },
    });

    if (!requester) {
      return NextResponse.json(
        { error: "Bạn không phải thành viên của nhóm này." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawMessage =
      typeof body?.message === "string"
        ? body.message
        : typeof body?.text === "string"
          ? body.text
          : "";
    const trimmedMessage = rawMessage.trim();

    if (!trimmedMessage) {
      return NextResponse.json(
        { error: "Nội dung tin nhắn không được để trống." },
        { status: 400 }
      );
    }

    if (trimmedMessage.length > 2000) {
      return NextResponse.json(
        { error: "Tin nhắn tối đa 2000 ký tự." },
        { status: 400 }
      );
    }

    // Lưu tin nhắn vào DB trước để lấy chính xác mốc created_at từ PostgreSQL
    const created = await prisma.chatMessage.create({
      data: {
        group_id: groupId,
        user_id: currentUserId,
        message: trimmedMessage,
      },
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
    });

    // Đánh dấu người gửi đã đọc đến ít nhất thời điểm tin vừa gửi
    const now = new Date();
    await prisma.groupMember.update({
      where: {
        group_id_user_id: {
          group_id: groupId,
          user_id: currentUserId,
        },
      },
      data: {
        last_read_at: created.created_at > now ? created.created_at : now,
      },
    });

    const formatted: RealtimeChatMessage = {
      id: created.id,
      group_id: created.group_id,
      user_id: created.user_id,
      sender: formatSenderName(created.user),
      text: created.message,
      created_at: created.created_at.toISOString(),
      avatar: created.user.avatar ?? created.user.image ?? null,
    };

    // Phát tin nhắn ngay lập tức cho các thành viên đang mở khung chat nhóm
    emitGroupMessage(groupId, formatted);

    return NextResponse.json(formatted, { status: 201 });
  } catch (error) {
    console.error("Lỗi gửi tin nhắn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi gửi tin nhắn." },
      { status: 500 }
    );
  }
}