"use client";

import { useEffect, useState } from "react";
import { Plus, Users, X } from "pulsoicon-react";
import GroupCard, { type GroupMemberAvatar } from "@/components/GroupCard";
import ManageGroup from "@/components/ManageGroup";
import GroupDetail, { type GroupItem } from "@/components/GroupDetail";
import RequireAuth from "@/components/RequireAuth";
import SearchableList from "@/components/SearchableList";
import { getSocket } from "@/lib/socket";
import { authClient } from "@/lib/auth-client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

function normalizeGroupMembers(
  members?: GroupItem["members"]
): GroupMemberAvatar[] {
  if (!members || members.length === 0) {
    return [{ name: "?", avatar: null }];
  }

  return members.map((member) =>
    typeof member === "string"
      ? { name: member, avatar: null }
      : { name: member.name || "?", avatar: member.avatar ?? null }
  );
}

export default function MyGroupsPage() {
  const { data: session, isPending } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;

  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<GroupItem | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [notifStatus, setNotifStatus] = useState<
    Record<number, "unread" | "read">
  >({});

  // Lắng nghe tin nhắn mới qua socket để bật chấm đỏ cho từng nhóm
  useEffect(() => {
    if (!currentUserId) return;

    const socket = getSocket();

    const handleNewGroupMessage = (newMsg: { group_id: number }) => {
      if (!selectedGroup || selectedGroup.id !== newMsg.group_id) {
        setNotifStatus((prev) => ({
          ...prev,
          [newMsg.group_id]: "unread",
        }));
      }
    };

    socket.on("receiveMessage", handleNewGroupMessage);
    return () => {
      socket.off("receiveMessage", handleNewGroupMessage);
    };
  }, [currentUserId, selectedGroup]);

  // Lấy danh sách nhóm của tài khoản đang đăng nhập
  useEffect(() => {
    if (!currentUserId) return;

    let isMounted = true;

    const loadGroups = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/users/${currentUserId}/groups`
        );
        if (response.ok && isMounted) {
          const data: GroupItem[] = await response.json();
          setGroups(data);

          const initialStatus: Record<number, "unread" | "read"> = {};
          data.forEach((g) => {
            if (g.hasUnread) {
              initialStatus[g.id] = "unread";
            }
          });
          setNotifStatus((prev) => ({ ...initialStatus, ...prev }));
        }
      } catch (error) {
        console.error("Lỗi khi tải danh sách nhóm:", error);
      } finally {
        if (isMounted) setHasLoaded(true);
      }
    };

    loadGroups();

    return () => {
      isMounted = false;
    };
  }, [currentUserId, refreshTrigger]);

  const handleGroupUpdated = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleGroupClick = async (group: GroupItem) => {
    setSelectedGroup(group);

    if (notifStatus[group.id] === "unread") {
      setNotifStatus((prev) => ({
        ...prev,
        [group.id]: "read",
      }));
    }

    window.dispatchEvent(new Event("clearNavbarNotif"));

    if (currentUserId) {
      try {
        await fetch(`${API_BASE}/api/groups/${group.id}/read`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: currentUserId }),
        });
      } catch (err) {
        console.error("Lỗi cập nhật trạng thái đọc:", err);
      }
    }
  };

  const isLoading = isPending || (Boolean(currentUserId) && !hasLoaded);

  return (
    <RequireAuth>
      <main className="relative mx-auto max-w-7xl px-6 py-10 lg:px-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-[var(--text)]">
              Nhóm của tôi
            </h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Quản lý và theo dõi chi tiêu trong các nhóm bạn tham gia.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-6 py-3 text-sm font-semibold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-90"
          >
            <Plus size={18} />
            <span>Tạo nhóm mới</span>
          </button>
        </div>

        <SearchableList kind="groups" items={groups} isLoading={isLoading}>
          {(groups) => (<>
        {isLoading ? (
          <div className="py-20 text-center text-[var(--text-muted)]">
            Đang tải danh sách nhóm...
          </div>
        ) : groups.length === 0 ? (
          <div className="hud-card rounded-3xl py-20 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
              <Users size={28} />
            </div>
            <h3 className="text-xl font-medium text-[var(--text)]">
              Bạn chưa tham gia nhóm nào
            </h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Hãy tạo một nhóm mới hoặc chờ bạn bè mời vào nhóm.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const status = notifStatus[group.id];
              return (
                <div
                  key={group.id}
                  onClick={() => handleGroupClick(group)}
                  className="relative cursor-pointer"
                >
                  {status === "unread" && (
                    <span className="absolute -right-1.5 -top-1.5 z-10 h-3.5 w-3.5 rounded-full border-2 border-[var(--background)] bg-[var(--danger)]" />
                  )}
                  {status === "read" && (
                    <span className="absolute -right-1.5 -top-1.5 z-10 h-3.5 w-3.5 rounded-full border-2 border-[var(--background)] bg-[var(--success)]" />
                  )}

                  <GroupCard
                    icon={<Users size={22} />}
                    name={group.name}
                    transactions={group.transaction_count || 0}
                    amount={`₫${(group.total_amount || 0).toLocaleString("vi-VN")}`}
                    members={normalizeGroupMembers(group.members)}
                  />
                </div>
              );
            })}
          </div>
        )}

          </>)}
        </SearchableList>

        {/* Modal Chi tiết Nhóm (Chat + Quản lý) */}
        {selectedGroup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-2xl">
              <button
                type="button"
                aria-label="Đóng chi tiết nhóm"
                onClick={() => setSelectedGroup(null)}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--border)]"
              >
                <X size={16} />
              </button>
              <div className="mt-4">
                <GroupDetail
                  group={selectedGroup}
                  onClose={() => setSelectedGroup(null)}
                  onGroupUpdated={handleGroupUpdated}
                />
              </div>
            </div>
          </div>
        )}

        {/* Modal Tạo nhóm */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-2xl">
              <button
                type="button"
                aria-label="Đóng hộp thoại tạo nhóm"
                onClick={() => setShowCreateModal(false)}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--border)]"
              >
                <X size={16} />
              </button>
              <div className="mt-4">
                <ManageGroup
                  onGroupCreated={() => {
                    handleGroupUpdated();
                    setShowCreateModal(false);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </RequireAuth>
  );
}
