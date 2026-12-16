"use client";

import {
  Suspense,
  useEffect,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";
import { Plus, Users, X } from "pulsoicon-react";
import GroupCard, { type GroupMemberAvatar } from "@/components/GroupCard";
import ManageGroup from "@/components/ManageGroup";
import GroupDetail, { type GroupItem } from "@/components/GroupDetail";
import RequireAuth from "@/components/RequireAuth";
import { authClient } from "@/lib/auth-client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
interface GroupsListResponse {
  items: GroupItem[];
  total: number;
  totalAvailable: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface GroupsLoadState {
  key: string;
  data: GroupsListResponse | null;
  error: string;
}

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

function MyGroupsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") ?? "default";
  const role = searchParams.get("role") ?? "all";
  const page = searchParams.get("page") ?? "1";

  const queryString = new URLSearchParams({
    q,
    sort,
    role,
    page,
  }).toString();

  const { data: session, isPending } =
    authClient.useSession();

  const currentUserId = session?.user?.id
    ? String(session.user.id)
    : null;

  const [loadState, setLoadState] =
    useState<GroupsLoadState | null>(null);

  const [showCreateModal, setShowCreateModal] =
    useState(false);

  const [selectedGroup, setSelectedGroup] =
    useState<GroupItem | null>(null);

  const [refreshTrigger, setRefreshTrigger] =
    useState(0);

  const requestKey = JSON.stringify([
    currentUserId,
    queryString,
  ]);

  const currentResult =
    loadState && loadState.key === requestKey
      ? loadState
      : null;

  const data = currentResult?.data ?? null;
  const groups = data?.items ?? [];
  const loadError = currentResult?.error ?? "";
  const isLoading = isPending || !currentResult;

  const actualPage = data?.page;

  useEffect(() => {
    if (
      actualPage === undefined ||
      String(actualPage) === page
    ) {
      return;
    }

    const params = new URLSearchParams(queryString);

    params.set("page", String(actualPage));

    router.replace(`/groups?${params.toString()}`, {
      scroll: false,
    });
  }, [actualPage, page, queryString, router]);

  // Tự kiểm tra tin nhắn chưa đọc từ DB định kỳ khi đang ở trang Nhóm
  useEffect(() => {
    if (!currentUserId || selectedGroup) return;

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setRefreshTrigger((prev) => prev + 1);
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [currentUserId, selectedGroup]);

  // Lấy danh sách nhóm và trạng thái hasUnread trực tiếp từ DB
  useEffect(() => {
    if (isPending || !currentUserId || selectedGroup) {
      return;
    }

    const controller = new AbortController();

    const loadGroups = async () => {
      let responseStatus: number | undefined; // cho phép giữ kết quả cũ khi gặp lỗi mạng
      try {
        const response = await fetch(
          `${API_BASE}/api/users/${currentUserId}/groups?${queryString}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        responseStatus = response.status;

        if (!response.ok) {
          throw new Error(
            response.status === 400
              ? "Tham số tìm kiếm không hợp lệ. Hãy đặt lại bộ lọc."
              : `Không thể tải danh sách nhóm (${response.status}).`
          );
        }

        const result: GroupsListResponse =
          await response.json();

        if (!controller.signal.aborted) {
          setLoadState({
            key: requestKey,
            data: result,
            error: "",
          });
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        const message =
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách nhóm.";

        const canKeepData =
          responseStatus === undefined ||
          responseStatus >= 500;

        setLoadState((prev) => ({
          key: requestKey,

          data:
            canKeepData && prev?.key === requestKey
              ? prev.data
              : null,

          error: message,
        }));
      }
    };

    void loadGroups();

    return () => {
      controller.abort();
    };
  }, [
    currentUserId,
    isPending,
    queryString,
    requestKey,
    refreshTrigger,
    selectedGroup,
  ]);

  const handleGroupUpdated = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleGroupClick = async (group: GroupItem) => {
    setSelectedGroup(group);

    // Chuyển chấm sang xanh ngay lập tức trên UI
    if (group.hasUnread) {
      setLoadState((prev) => {
        if (!prev || prev.key !== requestKey || !prev.data) {
          return prev;
        }

        return {
          ...prev,
          data: {
            ...prev.data,
            items: prev.data.items.map((g) =>
              g.id === group.id
                ? { ...g, hasUnread: false }
                : g
            ),
          },
        };
      });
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

  const handleCloseGroupDetail = () => {
    setSelectedGroup(null);
    setRefreshTrigger((prev) => prev + 1);
  };

  function handleSearch(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const params = new URLSearchParams({
      q: String(formData.get("q") ?? "").trim(),
      sort: String(formData.get("sort") ?? "default"),
      role: String(formData.get("role") ?? "all"),
      page: "1",
    });

    router.push(`/groups?${params.toString()}`, {
      scroll: false,
    });
  }

  function handleReset(
    event: MouseEvent<HTMLButtonElement>
  ) {
    event.currentTarget.form?.reset();

    router.push("/groups", {
      scroll: false,
    });
  }

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams({
      q,
      sort,
      role,
      page: String(nextPage),
    });

    router.push(`/groups?${params.toString()}`, {
      scroll: false,
    });
  }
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

        {/* thanh tìm kiếm và bộ lọc */}
        <form
          key={JSON.stringify([q, sort, role])}
          onSubmit={handleSearch}
          className="hud-card mb-6 flex flex-wrap items-end gap-3 rounded-2xl p-4"
        >
          <div className="min-w-0 flex-1 basis-56">
            <label
              htmlFor="group-search"
              className="mb-2 block text-sm font-medium text-[var(--text)]"
            >
              Tìm kiếm nhóm
            </label>

            <input
              id="group-search"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={100}
              placeholder="Nhập tên nhóm..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]"
            />
          </div>

          <div>
            <label
              htmlFor="group-role"
              className="mb-2 block text-sm font-medium text-[var(--text)]"
            >
              Vai trò
            </label>

            <select
              id="group-role"
              name="role"
              defaultValue={role}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]"
            >
              <option value="all">Tất cả</option>
              <option value="admin">Quản trị viên</option>
              <option value="member">Thành viên</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="group-sort"
              className="mb-2 block text-sm font-medium text-[var(--text)]"
            >
              Sắp xếp
            </label>

            <select
              id="group-sort"
              name="sort"
              defaultValue={sort}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]"
            >
              <option value="default">Mặc định</option>
              <option value="az">Tên A–Z</option>
              <option value="za">Tên Z–A</option>
            </select>
          </div>

          <button
            type="submit"
            className="rounded-xl [background:var(--button-primary)] px-5 py-3 text-sm font-semibold text-[var(--button-primary-text)]"
          >
            Tìm kiếm
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm text-[var(--text)]"
          >
            Đặt lại
          </button>
        </form>

        {!isLoading && data && (
          <p
            role="status"
            className="mb-4 text-sm text-[var(--text-muted)]"
          >
            Tìm thấy {data.total} kết quả trong{" "}
            {data.totalAvailable} nhóm
          </p>
        )}

        {loadError && data && (
          <p
            role="status"
            className="mb-4 text-sm text-[var(--danger)]"
          >
            Chưa thể cập nhật danh sách nhóm.
            Đang hiển thị dữ liệu đã tải trước đó.
          </p>
        )}

        {isLoading ? (
          <div className="py-20 text-center text-[var(--text-muted)]">
            Đang tải danh sách nhóm...
          </div>
        ) : loadError && !data ? (
          <div
            role="alert"
            className="hud-card rounded-3xl py-12 text-center text-[var(--danger)]"
          >
            {loadError}
          </div>
        ) : data?.totalAvailable === 0 ? (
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
        ) : groups.length === 0 ? (
          <div className="hud-card rounded-3xl py-12 text-center">
            <h3 className="font-medium text-[var(--text)]">
              Không tìm thấy nhóm phù hợp
            </h3>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Hãy thử từ khóa khác hoặc đặt lại bộ lọc.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <div
                key={group.id}
                onClick={() => handleGroupClick(group)}
                className="relative cursor-pointer"
              >
                {/* Đỏ: có tin mới từ người khác chưa đọc | Xanh: đã đọc hoặc mình là người nhắn cuối */}
                {group.hasUnread ? (
                  <span
                    title="Có tin nhắn chưa đọc"
                    className="absolute -right-1.5 -top-1.5 z-10 h-3.5 w-3.5 rounded-full border-2 border-[var(--background)] bg-[var(--danger)] shadow-sm"
                  />
                ) : (
                  <span
                    title="Đã đọc"
                    className="absolute -right-1.5 -top-1.5 z-10 h-3.5 w-3.5 rounded-full border-2 border-[var(--background)] bg-[var(--success)] shadow-sm"
                  />
                )}

                <GroupCard
                  icon={<Users size={22} />}
                  name={group.name}
                  transactions={group.transaction_count || 0}
                  amount={`₫${(group.total_amount || 0).toLocaleString("vi-VN")}`}
                  members={normalizeGroupMembers(group.members)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Khi chuyển trang, handlePageChange() giữ nguyên từ khóa, vai trò và thứ tự sắp xếp. Chỉ tham số page thay đổi. */}
        {!isLoading && data && data.totalPages > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => handlePageChange(data.page - 1)}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--text)] disabled:opacity-40"
            >
              Trang trước
            </button>

            <span className="text-sm text-[var(--text-muted)]">
              Trang {data.page}/{data.totalPages}
            </span>

            <button
              type="button"
              disabled={data.page >= data.totalPages}
              onClick={() => handlePageChange(data.page + 1)}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--text)] disabled:opacity-40"
            >
              Trang sau
            </button>
          </div>
        )}

        {/* Modal Chi tiết Nhóm (Chat + Quản lý) */}
        {selectedGroup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-2xl">
              <button
                type="button"
                aria-label="Đóng chi tiết nhóm"
                onClick={handleCloseGroupDetail}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--border)]"
              >
                <X size={16} />
              </button>
              <div className="mt-4">
                <GroupDetail
                  group={selectedGroup}
                  onClose={handleCloseGroupDetail}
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
export default function MyGroupsPage() {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-[var(--text-muted)]">
          Đang tải danh sách nhóm...
        </p>
      }
    >
      <MyGroupsPageContent />
    </Suspense>
  );
}