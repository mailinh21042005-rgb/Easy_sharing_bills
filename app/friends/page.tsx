"use client";

import { useEffect, useState } from "react";
import { Trash2, UserPlus, Users, X } from "pulsoicon-react";
import AddFriend from "@/components/AddFriend";
import RequireAuth from "@/components/RequireAuth";
import SearchableList from "@/components/SearchableList";
import UserAvatar from "@/components/UserAvatar";
import { authClient } from "@/lib/auth-client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface FriendItem {
  id: string;
  name: string;
  avatar?: string | null;
  username?: string | null;
}

function toAvatarUrl(value?: string | null): string | null {
  if (!value) return null;
  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("/") ||
    value.startsWith("data:")
  ) {
    return value;
  }
  return null;
}

export default function FriendsPage() {
  const { data: session, isPending } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;

  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (isPending) return;
    let isMounted = true;

    const loadFriends = async () => {
      if (!currentUserId) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE}/api/friends/${currentUserId}`
        );
        if (response.ok && isMounted) {
          const data: Array<
            Omit<FriendItem, "id"> & { id: string | number }
          > = await response.json();
          setFriends(
            Array.isArray(data)
              ? data.map((friend) => ({
                  ...friend,
                  id: String(friend.id),
                }))
              : []
          );
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách bạn bè:", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadFriends();
    return () => {
      isMounted = false;
    };
  }, [currentUserId, isPending, refreshTrigger]);

  const handleRemoveFriend = async (friendId: string, friendName: string) => {
    if (!currentUserId) return;
    if (!confirm(`Bạn có chắc chắn muốn hủy kết bạn với ${friendName}?`)) {
      return;
    }

    setRemovingId(friendId);
    try {
      const response = await fetch(`${API_BASE}/api/friends/remove`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: currentUserId,
          friend_id: friendId,
        }),
      });

      if (response.ok) {
        setFriends((prev) => prev.filter((f) => f.id !== friendId));
      } else {
        const data = await response.json();
        alert(data.error || "Không thể hủy kết bạn lúc này.");
      }
    } catch {
      alert("Lỗi khi hủy kết bạn.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <RequireAuth>
      <main className="mx-auto max-w-5xl px-6 py-10 lg:px-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
              <Users size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-semibold text-[var(--text)]">
                Bạn bè
              </h1>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Danh sách bạn bè hiện tại ({friends.length})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-6 py-3 text-sm font-semibold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-90"
          >
            <UserPlus size={18} />
            <span>Thêm bạn bè</span>
          </button>
        </div>

        <SearchableList kind="friends" items={friends} isLoading={isLoading}>
          {(friends) => (<>
        {isLoading ? (
          <div className="py-20 text-center text-sm text-[var(--text-muted)]">
            Đang tải danh sách bạn bè...
          </div>
        ) : friends.length === 0 ? (
          <div className="hud-card rounded-3xl py-20 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
              <Users size={28} />
            </div>
            <h3 className="text-lg font-medium text-[var(--text)]">
              Bạn chưa có bạn bè nào
            </h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Bấm &ldquo;Thêm bạn bè&rdquo; để tìm kiếm qua số điện thoại hoặc
              username.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className="hud-card flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar
                    src={toAvatarUrl(friend.avatar)}
                    name={friend.name}
                    className="h-10 w-10 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">
                      {friend.name}
                    </p>
                    {friend.username && (
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        @{friend.username}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={removingId === friend.id}
                  onClick={() => handleRemoveFriend(friend.id, friend.name)}
                  aria-label={`Hủy kết bạn với ${friend.name}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger-soft)] disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  <span>Xóa</span>
                </button>
              </div>
            ))}
          </div>
        )}

          </>)}
        </SearchableList>

        {/* Modal Thêm bạn bè */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-2xl">
              <button
                type="button"
                aria-label="Đóng hộp thoại thêm bạn bè"
                onClick={() => {
                  setShowAddModal(false);
                  setRefreshTrigger((prev) => prev + 1);
                }}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--border)]"
              >
                <X size={16} />
              </button>
              <div className="mt-2">
                <AddFriend
                  onFriendAdded={() => setRefreshTrigger((prev) => prev + 1)}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </RequireAuth>
  );
}
