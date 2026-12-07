"use client";

import { useState } from "react";
import { Search, UserPlus } from "pulsoicon-react";
import UserAvatar from "@/components/UserAvatar";
import { authClient } from "@/lib/auth-client";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface SearchUserResult {
  id: string;
  name: string;
  phone?: string | null;
  username?: string | null;
  avatar?: string | null;
}

interface AddFriendProps {
  onFriendAdded?: () => void;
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

export default function AddFriend({ onFriendAdded }: AddFriendProps) {
  const { data: session } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;
  const senderName = session?.user?.ten || session?.user?.name || "";

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState<SearchUserResult | null>(
    null
  );
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setIsSearching(true);
    setError("");
    setSuccessMessage("");
    setSearchResult(null);

    try {
      const response = await fetch(`${API_BASE}/api/users/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ searchQuery: trimmed, dienthoai: trimmed }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Không tìm thấy người dùng.");
      }

      const foundId = String(data.id);
      if (currentUserId && foundId === currentUserId) {
        setError("Bạn không thể tự kết bạn với chính mình.");
        return;
      }

      const fullName =
        [data.hodem, data.tenlot, data.ten].filter(Boolean).join(" ") ||
        data.name ||
        data.username ||
        "Người dùng";

      setSearchResult({
        id: foundId,
        name: fullName,
        phone: data.dienthoai,
        username: data.username,
        avatar: toAvatarUrl(data.avatar),
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi tìm kiếm."
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddFriend = async () => {
    if (!currentUserId || !searchResult) return;

    setIsAdding(true);
    setError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_BASE}/api/friends/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: currentUserId,
          friend_id: searchResult.id,
          sender_name: senderName,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Không thể gửi lời mời kết bạn.");
      }

      setSuccessMessage(data.message || "Đã gửi lời mời kết bạn!");
      setSearchResult(null);
      setSearchQuery("");
      onFriendAdded?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--text)]">Tìm bạn bè</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Nhập số điện thoại hoặc username để gửi lời mời kết bạn.
      </p>

      <form onSubmit={handleSearch} className="mt-5 flex gap-2.5">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            placeholder="Nhập SĐT hoặc username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching || !searchQuery.trim()}
          className="shrink-0 rounded-xl [background:var(--button-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90 disabled:opacity-50"
        >
          {isSearching ? "Đang tìm..." : "Tìm kiếm"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      {successMessage && (
        <p className="mt-3 text-sm text-[var(--success)]">{successMessage}</p>
      )}

      {searchResult && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <UserAvatar
              src={searchResult.avatar}
              name={searchResult.name}
              className="h-11 w-11 shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate font-semibold text-[var(--text)]">
                {searchResult.name}
              </p>
              <p className="truncate text-xs text-[var(--text-muted)]">
                {[
                  searchResult.username ? `@${searchResult.username}` : null,
                  searchResult.phone,
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isAdding}
            onClick={handleAddFriend}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--button-secondary)] px-4 py-2 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:border-[var(--border-strong)] disabled:opacity-50"
          >
            <UserPlus size={16} />
            <span>{isAdding ? "Đang gửi..." : "Thêm bạn"}</span>
          </button>
        </div>
      )}
    </div>
  );
}