"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Settings } from "pulsoicon-react";
import { authClient } from "@/lib/auth-client";
import ChatBubble, { ChatMessageItem } from "./ChatBubble";
import UserAvatar from "./UserAvatar";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface GroupItem {
  id: number;
  name: string;
  members?: Array<string | { name?: string; avatar?: string | null }>;
  transaction_count?: number;
  total_amount?: number;
  hasUnread?: boolean;
}

type ApiChatMessageItem = Omit<ChatMessageItem, "user_id"> & {
  user_id: string | number;
};

interface MemberItem {
  id: string;
  name: string;
  role: string;
  avatar?: string | null;
}

interface FriendItem {
  id: string;
  name: string;
  avatar?: string | null;
}

interface GroupDetailProps {
  group: GroupItem;
  onClose: () => void;
  onGroupUpdated: () => void;
}

function mergeUniqueMessages(
  prev: ChatMessageItem[],
  incoming: ChatMessageItem
): ChatMessageItem[] {
  if (incoming.id !== undefined && prev.some((m) => m.id === incoming.id)) {
    return prev;
  }
  return [...prev, incoming];
}

export default function GroupDetail({
  group,
  onClose,
  onGroupUpdated,
}: GroupDetailProps) {
  const { data: session } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;

  const [viewMode, setViewMode] = useState<"chat" | "settings">("chat");
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMessageItem[]>([]);
  const [isLoadingChat, setIsLoadingChat] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  const [members, setMembers] = useState<MemberItem[]>([]);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Tự động cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, viewMode]);

  // Tải lịch sử tin nhắn từ DB + mở luồng real-time SSE
  useEffect(() => {
    if (!currentUserId || !group.id || viewMode !== "chat") return;

    let isCancelled = false;
    let eventSource: EventSource | null = null;

    const markGroupAsRead = () => {
      fetch(`${API_BASE}/api/groups/${group.id}/read`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: currentUserId }),
      }).catch(() => {});
    };

    const initChat = async () => {
      setIsLoadingChat(true);
      setChatError("");

      let latestId = 0;

      try {
        const res = await fetch(`${API_BASE}/api/groups/${group.id}/messages`, {
          cache: "no-store",
        });
        const data: ApiChatMessageItem[] = await res.json();

        if (!res.ok) {
          throw new Error("Không thể tải lịch sử tin nhắn.");
        }

        if (isCancelled) return;

        const normalized: ChatMessageItem[] = Array.isArray(data)
          ? data.map((msg) => ({ ...msg, user_id: String(msg.user_id) }))
          : [];

        setChatHistory(normalized);
        latestId = normalized.reduce(
          (max, m) => (typeof m.id === "number" && m.id > max ? m.id : max),
          0
        );
        markGroupAsRead();
      } catch (err) {
        if (!isCancelled) {
          setChatError(
            err instanceof Error
              ? err.message
              : "Lỗi tải lịch sử trò chuyện."
          );
        }
      } finally {
        if (!isCancelled) setIsLoadingChat(false);
      }

      if (isCancelled) return;

      // Mở kết nối SSE nhận tin nhắn thời gian thực
      eventSource = new EventSource(
        `${API_BASE}/api/groups/${group.id}/stream?afterId=${latestId}`
      );

      eventSource.onopen = () => {
        if (!isCancelled) setIsRealtimeConnected(true);
      };

      eventSource.onmessage = (event) => {
        if (isCancelled) return;
        try {
          const parsed: ApiChatMessageItem = JSON.parse(event.data);
          const normalized: ChatMessageItem = {
            ...parsed,
            user_id: String(parsed.user_id),
          };
          setChatHistory((prev) => mergeUniqueMessages(prev, normalized));

          if (normalized.user_id !== currentUserId) {
            markGroupAsRead();
          }
        } catch {
          // Bỏ qua payload lỗi định dạng
        }
      };

      eventSource.onerror = () => {
        if (!isCancelled) setIsRealtimeConnected(false);
      };
    };

    void initChat();

    return () => {
      isCancelled = true;
      setIsRealtimeConnected(false);
      eventSource?.close();
    };
  }, [group.id, currentUserId, viewMode]);

  // Load thành viên và bạn bè khi mở tab Quản lý
  useEffect(() => {
    const fetchData = async () => {
      if (!currentUserId || viewMode !== "settings") return;
      try {
        const friendsRes = await fetch(
          `${API_BASE}/api/friends/${currentUserId}`
        );
        if (friendsRes.ok) {
          const friendData: Array<
            Omit<FriendItem, "id"> & { id: string | number }
          > = await friendsRes.json();
          setFriends(
            friendData.map((friend) => ({
              ...friend,
              id: String(friend.id),
            }))
          );
        }

        const membersRes = await fetch(
          `${API_BASE}/api/groups/${group.id}/members`
        );
        if (membersRes.ok) {
          const membersData: Array<
            Omit<MemberItem, "id"> & { id: string | number }
          > = await membersRes.json();
          const formatted: MemberItem[] = membersData.map((member) => ({
            ...member,
            id: String(member.id),
            name: String(member.id) === currentUserId ? "Bạn" : member.name,
          }));
          setMembers(formatted);
        }
      } catch (error) {
        console.error("Lỗi tải dữ liệu nhóm:", error);
      }
    };
    void fetchData();
  }, [currentUserId, group.id, viewMode]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || !currentUserId || isSending) return;

    setIsSending(true);
    setChatError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/api/groups/${group.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Không thể gửi tin nhắn.");
      }

      const savedMessage: ChatMessageItem = {
        ...data,
        user_id: String(data.user_id),
      };
      setChatHistory((prev) => mergeUniqueMessages(prev, savedMessage));
    } catch (err) {
      // Khôi phục lại nội dung chưa gửi được để người dùng gửi lại
      setMessage(trimmed);
      setChatError(
        err instanceof Error ? err.message : "Lỗi kết nối khi gửi tin nhắn."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleAddMember = async (friend: FriendItem) => {
    try {
      const response = await fetch(`${API_BASE}/api/groups/add-member`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group_id: group.id, user_id: friend.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      alert(data.message);
      setMembers((prev) => [...prev, { ...friend, role: "MEMBER" }]);
      onGroupUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Lỗi thêm thành viên");
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!confirm(`Bạn có chắc muốn xóa ${memberName} khỏi nhóm?`)) return;
    try {
      const response = await fetch(`${API_BASE}/api/groups/remove-member`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ group_id: group.id, user_id: memberId }),
      });
      if (!response.ok) throw new Error("Lỗi khi xóa thành viên");

      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      onGroupUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Lỗi xóa thành viên");
    }
  };

  const isAdmin =
    members.find((m) => m.id === currentUserId)?.role?.toLowerCase() ===
    "admin";

  const handleDeleteGroup = async () => {
    if (!isAdmin) {
      alert("Bạn không có quyền giải tán nhóm này!");
      return;
    }
    if (
      !confirm(
        "Cảnh báo: Bạn có chắc chắn muốn giải tán nhóm này không? Toàn bộ dữ liệu chat và thành viên sẽ bị xóa."
      )
    )
      return;

    try {
      const response = await fetch(`${API_BASE}/api/groups/${group.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Lỗi khi giải tán nhóm");

      alert("Đã giải tán nhóm thành công!");
      onGroupUpdated();
      onClose();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Lỗi giải tán nhóm");
    }
  };

  const availableFriends = friends.filter(
    (friend) => !members.some((m) => m.id === friend.id)
  );

  return (
    <div className="flex h-[80vh] flex-col overflow-hidden">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between border-b border-[var(--border)] pb-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">{group.name}</h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>{group.members?.length || 1} thành viên</span>
            {viewMode === "chat" && (
              <span className="inline-flex items-center gap-1">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isRealtimeConnected
                      ? "bg-[var(--success)]"
                      : "bg-[var(--warning)]"
                  }`}
                />
                <span>
                  {isRealtimeConnected ? "Trực tuyến" : "Đang kết nối..."}
                </span>
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setViewMode(viewMode === "chat" ? "settings" : "chat")
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--border)]"
          >
            {viewMode === "chat" ? (
              <>
                <Settings size={15} />
                <span>Quản lý</span>
              </>
            ) : (
              <>
                <MessageCircle size={15} />
                <span>Chat</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Màn hình chat */}
      {viewMode === "chat" && (
        <>
          <div className="mt-2 flex-1 space-y-4 overflow-y-auto rounded-xl bg-[var(--background)] p-2 sm:p-4">
            {isLoadingChat ? (
              <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
                Đang tải lịch sử trò chuyện...
              </p>
            ) : chatHistory.length === 0 ? (
              <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
                Chưa có tin nhắn nào. Bắt đầu trò chuyện!
              </p>
            ) : (
              chatHistory.map((msg, index) => (
                <ChatBubble
                  key={msg.id ?? index}
                  message={msg}
                  isMe={String(msg.user_id) === currentUserId}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {chatError && (
            <p
              role="alert"
              className="mt-2 rounded-xl bg-[var(--danger-soft)] px-3 py-1.5 text-xs font-medium text-[var(--danger)]"
            >
              {chatError}
            </p>
          )}

          <form
            onSubmit={handleSendMessage}
            className="mt-3 flex gap-2 border-t border-[var(--border)] pt-4"
          >
            <input
              type="text"
              placeholder="Nhập tin nhắn..."
              value={message}
              disabled={isSending}
              onChange={(e) => setMessage(e.target.value)}
              className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm text-[var(--text)] shadow-sm outline-none transition focus:border-[var(--primary)] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !message.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full [background:var(--button-primary)] text-[var(--button-primary-text)] shadow-md transition hover:opacity-85 disabled:opacity-50"
            >
              <Send size={17} />
            </button>
          </form>
        </>
      )}

      {/* Màn hình quản lý nhóm */}
      {viewMode === "settings" && (
        <div className="flex-1 space-y-6 overflow-y-auto py-2">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-[var(--text)]">
                Thành viên ({members.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowAddMember(!showAddMember)}
                className="text-sm text-[var(--primary)]"
              >
                {showAddMember ? "Đóng" : "+ Thêm mới"}
              </button>
            </div>

            {showAddMember && (
              <div className="mb-4 space-y-2 border-b border-[var(--border)] pb-4">
                {availableFriends.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Không còn bạn bè nào chưa vào nhóm.
                  </p>
                ) : (
                  availableFriends.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <UserAvatar
                          src={friend.avatar}
                          name={friend.name}
                          className="h-8 w-8 text-xs"
                        />
                        <span className="truncate text-sm text-[var(--text)]">
                          {friend.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddMember(friend)}
                        className="rounded bg-[var(--primary-soft)] px-3 py-1 text-xs text-[var(--primary)] transition hover:opacity-80"
                      >
                        Thêm
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="space-y-3">
              {members.map((m) => {
                const memberIsAdmin = m.role?.toLowerCase() === "admin";
                return (
                  <div key={m.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        src={m.avatar}
                        name={m.name}
                        className="h-8 w-8 text-xs"
                      />
                      <span className="text-sm text-[var(--text)]">
                        {m.name} {memberIsAdmin && "(Admin)"}
                      </span>
                    </div>
                    {!memberIsAdmin && isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.id, m.name)}
                        className="text-xs text-[var(--danger)] hover:underline"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={handleDeleteGroup}
              className="w-full rounded-xl border border-[var(--danger)] py-3 text-sm font-semibold text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
            >
              Giải tán nhóm
            </button>
          )}
        </div>
      )}
    </div>
  );
}