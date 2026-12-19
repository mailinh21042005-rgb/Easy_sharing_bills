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
import { Trash2, UserPlus, Users, X } from "pulsoicon-react";
import AddFriend from "@/components/AddFriend";
import RequireAuth from "@/components/RequireAuth";
import UserAvatar from "@/components/UserAvatar";
import { authClient } from "@/lib/auth-client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface FriendItem {
  id: string;
  name: string;
  avatar?: string | null;
  username?: string | null;
}

interface FriendsListResponse {
  items: FriendItem[];
  total: number;
  totalAvailable: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface FriendsLoadState {
  key: string;
  data: FriendsListResponse | null;
  error: string;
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

function FriendsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") ?? "default";
  const page = searchParams.get("page") ?? "1";

  const queryString = new URLSearchParams({
    q,
    sort,
    page,
  }).toString();
  const { data: session, isPending } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;

  const [loadState, setLoadState] =
  useState<FriendsLoadState | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);

  const [removingId, setRemovingId] =
    useState<string | null>(null);

  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const requestKey = JSON.stringify([
    currentUserId,
    queryString,
    refreshTrigger,
  ]);

  const currentResult =
    loadState && loadState.key === requestKey
      ? loadState
      : null;

  const data = currentResult?.data ?? null;
  const friends = data?.items ?? [];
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

    router.replace(`/friends?${params.toString()}`, {
      scroll: false,
    });
  }, [actualPage, page, queryString, router]);

  useEffect(() => {
    if (isPending || !currentUserId) return;

    const controller = new AbortController();

    const loadFriends = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/friends/${currentUserId}?${queryString}`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 400
              ? "Tham số tìm kiếm không hợp lệ. Hãy đặt lại bộ lọc."
              : `Không thể tải danh sách bạn bè (${response.status}).`
          );
        }

        const result: FriendsListResponse =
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

        setLoadState({
          key: requestKey,
          data: null,
          error:
            error instanceof Error
              ? error.message
              : "Không thể tải danh sách bạn bè.",
        });
      }
    };

    void loadFriends();

    return () => {
      controller.abort();
    };
  }, [
    currentUserId,
    isPending,
    queryString,
    requestKey,
  ]);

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
        setRefreshTrigger((prev) => prev + 1);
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

  function handleSearch(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const params = new URLSearchParams({
      q: String(formData.get("q") ?? "").trim(),
      sort: String(formData.get("sort") ?? "default"),
      page: "1",
    });

    router.push(`/friends?${params.toString()}`, {
      scroll: false,
    });
  }

  function handleReset(
    event: MouseEvent<HTMLButtonElement>
  ) {
    event.currentTarget.form?.reset();

    router.push("/friends", {
      scroll: false,
    });
  }

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams({
      q,
      sort,
      page: String(nextPage),
    });

    router.push(`/friends?${params.toString()}`, {
      scroll: false,
    });
  }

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
                Danh sách bạn bè hiện tại {data ? ` (${data.totalAvailable})` : ""}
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

        <form
          key={JSON.stringify([q, sort])}
          onSubmit={handleSearch}
          className="hud-card mb-6 flex flex-wrap items-end gap-3 rounded-2xl p-4"
        >
          <div className="min-w-0 flex-1 basis-56">
            <label
              htmlFor="friend-search"
              className="mb-2 block text-sm font-medium text-[var(--text)]"
            >
              Tìm kiếm bạn bè
            </label>

            <input
              id="friend-search"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={100}
              placeholder="Nhập tên hoặc username..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]"
            />
          </div>

          <div>
            <label
              htmlFor="friend-sort"
              className="mb-2 block text-sm font-medium text-[var(--text)]"
            >
              Sắp xếp
            </label>

            <select
              id="friend-sort"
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
            Tìm thấy {data.total} kết quả
          </p>
        )}

        {isLoading ? (
          <div className="py-20 text-center text-sm text-[var(--text-muted)]">
            Đang tải danh sách bạn bè...
          </div>
        ) : loadError ? (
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
            <h3 className="text-lg font-medium text-[var(--text)]">
              Bạn chưa có bạn bè nào
            </h3>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Bấm &ldquo;Thêm bạn bè&rdquo; để tìm kiếm qua số điện thoại hoặc
              username.
            </p>
          </div>
        ) : friends.length === 0 ? (
          <div className="hud-card rounded-3xl py-12 text-center">
            <h3 className="font-medium text-[var(--text)]">
              Không tìm thấy bạn bè phù hợp
            </h3>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Hãy thử từ khóa khác hoặc đặt lại bộ lọc.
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

        {!isLoading &&
          data &&
          data.totalPages > 1 && (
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

export default function FriendsPage() {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-[var(--text-muted)]">
          Đang tải danh sách bạn bè...
        </p>
      }
    >
      <FriendsPageContent />
    </Suspense>
  );
}