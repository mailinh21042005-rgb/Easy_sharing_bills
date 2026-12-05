"use client";

import { useState, useEffect, useRef } from "react";
import { getSocket } from "@/lib/socket";
import { authClient } from "@/lib/auth-client";
import ChatBubble, { ChatMessageItem } from "./ChatBubble";
import UserAvatar from "./UserAvatar";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface GroupItem {
  id: number;
  name: string;
  members?: Array<
    string | { name?: string; avatar?: string | null }
  >;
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

interface StoredUser {
  id: string;
  ten: string;
}

interface GroupDetailProps {
  group: GroupItem;
  onClose: () => void;
  onGroupUpdated: () => void;
}

export default function GroupDetail({
  group,
  onClose,
  onGroupUpdated,
}: GroupDetailProps) {
  const { data: session } = authClient.useSession();
  const [viewMode, setViewMode] = useState<"chat" | "settings">("chat");
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMessageItem[]>([]);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [showAddMember, setShowAddMember] = useState(false);
  const [storedUser, setStoredUser] = useState<StoredUser | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = storedUser?.id ?? null;

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const parsedUser: { id?: unknown; ten?: unknown } = JSON.parse(userStr);
        const userId = parsedUser.id;
        if (typeof userId === "string" || typeof userId === "number") {
          setStoredUser({
            id: String(userId),
            ten: typeof parsedUser.ten === "string" ? parsedUser.ten : "",
          });
        } else {
          setStoredUser(null);
        }
      } catch {
        setStoredUser(null);
      }
    }
  }, []);

  // Cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, viewMode]);

  // Thiết lập Socket và kéo tin nhắn cũ
  useEffect(() => {
    if (!currentUserId || !group.id) return;

    const socket = getSocket();
    socket.emit("joinGroup", group.id);

    fetch(`${API_BASE}/api/groups/${group.id}/messages`)
      .then((res) => res.json())
      .then((data: ApiChatMessageItem[]) => {
        setChatHistory(
          Array.isArray(data)
            ? data.map((msg) => ({ ...msg, user_id: String(msg.user_id) }))
            : [],
        );
      })
      .catch((err) => console.error(err));

    const handleNewMessage = (newMsg: ChatMessageItem) => {
      if (newMsg.group_id === group.id) {
        setChatHistory((prev) => [
          ...prev,
          { ...newMsg, user_id: String(newMsg.user_id) },
        ]);
      }
    };

    socket.on("receiveMessage", handleNewMessage);
    return () => {
      socket.off("receiveMessage", handleNewMessage);
    };
  }, [group.id, currentUserId]);

  // Load thành viên và bạn bè khi mở tab Quản lý
  useEffect(() => {
    const fetchData = async () => {
      if (!currentUserId || viewMode !== "settings") return;
      try {
        const friendsRes = await fetch(`${API_BASE}/api/friends/${currentUserId}`);
        if (friendsRes.ok) {
          const friendData: Array<Omit<FriendItem, "id"> & { id: string | number }> =
            await friendsRes.json();
          setFriends(friendData.map((friend) => ({
            ...friend,
            id: String(friend.id),
          })));
        }

        const membersRes = await fetch(
          `${API_BASE}/api/groups/${group.id}/members`
        );
        if (membersRes.ok) {
          const membersData: Array<Omit<MemberItem, "id"> & { id: string | number }> =
            await membersRes.json();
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
    fetchData();
  }, [currentUserId, group.id, viewMode]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !storedUser) return;

    const socket = getSocket();
    socket.emit("sendMessage", {
      group_id: group.id,
      user_id: storedUser.id,
      message: message.trim(),
      sender_name: storedUser.ten,
      avatar:
        session?.user.avatar ??
        session?.user.image ??
        storedUser.ten.charAt(0).toUpperCase(),
    });
    setMessage("");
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
    members
      .find((m) => m.id === currentUserId)
      ?.role?.toLowerCase() === "admin";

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

  return (
    <div className="flex h-[80vh] flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-2">
        <div>
          <h2 className="text-xl font-bold text-[var(--text)]">{group.name}</h2>
          <p className="text-xs text-[var(--text-muted)]">
            {group.members?.length || 1} thành viên
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() =>
              setViewMode(viewMode === "chat" ? "settings" : "chat")
            }
            className="rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--border)]"
          >
            {viewMode === "chat" ? "⚙️ Quản lý" : "💬 Chat"}
          </button>
        </div>
      </div>

      {/* Màn hình chat */}
      {viewMode === "chat" && (
        <>
          <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-4 bg-[var(--background)] rounded-xl mt-2">
            {chatHistory.length === 0 && (
              <p className="text-center text-sm text-[var(--text-muted)] mt-4">
                Chưa có tin nhắn nào. Bắt đầu trò chuyện!
              </p>
            )}

            {chatHistory.map((msg, index) => (
              <ChatBubble
                key={msg.id || index}
                message={msg}
                isMe={msg.user_id === currentUserId}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4"
          >
            <input
              type="text"
              placeholder="Nhập tin nhắn..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] outline-none transition shadow-sm"
            />
            <button
              type="submit"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-text)] hover:opacity-80 shadow-md transition"
            >
              ➤
            </button>
          </form>
        </>
      )}

      {/* Màn hình quản lý nhóm */}
      {viewMode === "settings" && (
        <div className="flex-1 overflow-y-auto space-y-6 py-2">
          <div className="rounded-2xl bg-[var(--surface-soft)] p-4 border border-[var(--border)]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-[var(--text)]">
                Thành viên ({members.length})
              </h3>
              <button
                onClick={() => setShowAddMember(!showAddMember)}
                className="text-sm text-[var(--primary)]"
              >
                {showAddMember ? "Đóng" : "+ Thêm mới"}
              </button>
            </div>

            {showAddMember && (
              <div className="mb-4 space-y-2 border-b border-[var(--border)] pb-4">
                {friends.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Chưa có bạn bè để thêm.
                  </p>
                ) : (
                  friends.map((friend) => (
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
                        onClick={() => handleAddMember(friend)}
                        className="text-xs bg-[var(--primary-soft)] text-[var(--primary)] px-3 py-1 rounded transition hover:opacity-80"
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
              onClick={handleDeleteGroup}
              className="w-full rounded-xl border border-[var(--danger)] py-3 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)] transition"
            >
              Giải tán nhóm
            </button>
          )}
        </div>
      )}
    </div>
  );
}