import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  subscribeGroupEvents,
  type RealtimeChatMessage,
} from "@/lib/chat-events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HEARTBEAT_INTERVAL_MS = 15000; // Gửi heartbeat mỗi 15s (trong ngưỡng 15-20s)
const DB_SYNC_INTERVAL_MS = 2000;
const MAX_STREAM_LIFETIME_MS = 55000; // Đóng chủ động trước ngưỡng 60s để client tự reconnect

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

      const kickAndClose = (reason: string) => {
        if (closed) return;
        safeEnqueue(`event: removed\ndata: ${JSON.stringify({ reason })}\n\n`);
        cleanup();
      };

      const sendMessage = (msg: RealtimeChatMessage) => {
        if (closed || msg.id <= lastId) return;
        lastId = msg.id;
        safeEnqueue(`id: ${msg.id}\ndata: ${JSON.stringify(msg)}\n\n`);
      };

      // Báo trình duyệt tự nối lại sau 1.5s và gửi ngay heartbeat mở luồng
      safeEnqueue("retry: 1500\n: heartbeat\n\n");

      // 1. Lắng nghe tin nhắn mới & lệnh ngắt kết nối khi bị xóa khỏi nhóm
      const unsubscribe = subscribeGroupEvents(groupId, {
        userId: currentUserId,
        onMessage: sendMessage,
        onRemoved: kickAndClose,
      });

      // 2. Đồng bộ tin nhắn từ DB + xác minh lại tư cách thành viên mỗi 2s
      const syncFromDb = async () => {
        if (closed || isSyncing) return;
        isSyncing = true;
        try {
          const stillMember = await prisma.groupMember.findUnique({
            where: {
              group_id_user_id: {
                group_id: groupId,
                user_id: currentUserId,
              },
            },
            select: { user_id: true },
          });

          if (!stillMember) {
            kickAndClose("Bạn không còn là thành viên của nhóm này.");
            return;
          }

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

      if (lastId > 0) {
        void syncFromDb();
      }

      const pollTimer = setInterval(() => {
        void syncFromDb();
      }, DB_SYNC_INTERVAL_MS);

      // Heartbeat định kỳ mỗi 15s giữ kết nối HTTP streaming không bị proxy/CDN ngắt
      const heartbeatTimer = setInterval(() => {
        safeEnqueue(": heartbeat\n\n");
      }, HEARTBEAT_INTERVAL_MS);

      // Chủ động đóng gọn trước ngưỡng 60s để EventSource tự nối lại kèm Last-Event-ID
      const maxLifeTimer = setTimeout(() => {
        cleanup();
      }, MAX_STREAM_LIFETIME_MS);

      cleanup = () => {
        if (closed) return;
        closed = true;
        unsubscribe();
        clearInterval(pollTimer);
        clearInterval(heartbeatTimer);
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