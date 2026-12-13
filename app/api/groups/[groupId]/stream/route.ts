import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  subscribeGroupMessages,
  type RealtimeChatMessage,
} from "@/lib/chat-events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { groupId: rawGroupId } = await params;
  const groupId = Number(rawGroupId);

  if (!Number.isInteger(groupId)) {
    return new Response("Invalid group id", { status: 400 });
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
    return new Response("Forbidden", { status: 403 });
  }

  const url = new URL(req.url);
  const headerLastId = Number(req.headers.get("last-event-id") || "0");
  const queryAfterId = Number(url.searchParams.get("afterId") || "0");
  let lastId = Math.max(
    Number.isInteger(headerLastId) && headerLastId > 0 ? headerLastId : 0,
    Number.isInteger(queryAfterId) && queryAfterId > 0 ? queryAfterId : 0
  );

  const encoder = new TextEncoder();

  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let isSyncing = false;

      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      const sendMessage = (msg: RealtimeChatMessage) => {
        if (msg.id <= lastId) return;
        lastId = msg.id;
        safeEnqueue(`id: ${msg.id}\ndata: ${JSON.stringify(msg)}\n\n`);
      };

      // Báo trình duyệt tự nối lại sau 1.5s nếu kết nối đóng
      safeEnqueue("retry: 1500\n\n");

      // 1. Nhận tin tức thì qua in-memory bus (0ms trên Localhost / cùng instance)
      const unsubscribe = subscribeGroupMessages(groupId, sendMessage);

      // 2. Đồng bộ từ DB mỗi 2s để hoạt động ổn định cả trên Vercel Serverless đa instance
      const syncFromDb = async () => {
        if (closed || isSyncing) return;
        isSyncing = true;
        try {
          const newerMessages = await prisma.chatMessage.findMany({
            where: {
              group_id: groupId,
              ...(lastId > 0 ? { id: { gt: lastId } } : {}),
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
            orderBy: { id: "asc" },
            take: 50,
          });

          for (const msg of newerMessages) {
            sendMessage({
              id: msg.id,
              group_id: msg.group_id,
              user_id: msg.user_id,
              sender: formatSenderName(msg.user),
              text: msg.message,
              created_at: msg.created_at.toISOString(),
              avatar: msg.user.avatar ?? msg.user.image ?? null,
            });
          }
        } catch (err) {
          console.error("Lỗi đồng bộ chat SSE:", err);
        } finally {
          isSyncing = false;
        }
      };

      // Đồng bộ bù ngay khi vừa reconnect (nếu có tin nhắn rơi vào khoảng chuyển nối)
      if (lastId > 0) {
        void syncFromDb();
      }

      const pollTimer = setInterval(() => {
        void syncFromDb();
      }, 2000);

      // Giữ kết nối sống
      const pingTimer = setInterval(() => {
        safeEnqueue(": ping\n\n");
      }, 15000);

      // Chủ động đóng gọn sau 25s để tránh timeout Serverless (EventSource tự nối lại kèm Last-Event-ID)
      const maxLifeTimer = setTimeout(() => {
        cleanup();
      }, 25000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        unsubscribe();
        clearInterval(pollTimer);
        clearInterval(pingTimer);
        clearTimeout(maxLifeTimer);
        try {
          controller.close();
        } catch {
          // Stream đã đóng sẵn
        }
      };

      req.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}