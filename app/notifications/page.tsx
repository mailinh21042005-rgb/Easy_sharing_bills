"use client";

import { useEffect, useState } from "react";
import { Bell } from "pulsoicon-react";
import RequireAuth from "@/components/RequireAuth";

interface FriendRequest {
  sender_id: string;
  hodem?: string | null;
  tenlot?: string | null;
  ten: string;
}

export default function NotificationsPage() {
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      const userStr = localStorage.getItem("user");
      let userId: string | null = null;

      if (userStr) {
        try {
          const storedUser: { id?: unknown } = JSON.parse(userStr);
          const storedId = storedUser.id;
          if (typeof storedId === "string" || typeof storedId === "number") {
            userId = String(storedId);
          }
        } catch {
          userId = null;
        }
      }

      if (!userId) {
        if (isMounted) setIsLoading(false);
        return;
      }

      if (isMounted) setCurrentUserId(userId);

      try {
        const res = await fetch(`/api/notifications/${userId}`);
        if (res.ok) {
          const data: Array<
            Omit<FriendRequest, "sender_id"> & { sender_id: string | number }
          > = await res.json();
          if (isMounted) {
            setRequests(
              Array.isArray(data)
                ? data.map((request) => ({
                    ...request,
                    sender_id: String(request.sender_id),
                  }))
                : [],
            );
          }
        }
      } catch (err) {
        console.error("Lỗi tải thông báo:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadNotifications();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRespond = async (
    senderId: string,
    action: "accepted" | "rejected"
  ) => {
    if (!currentUserId) return;
    setProcessingId(senderId);

    try {
      const res = await fetch("/api/friends/respond", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: senderId,
          receiver_id: currentUserId,
          action,
        }),
      });

      if (res.ok) {
        setRequests((prev) => prev.filter((req) => req.sender_id !== senderId));
      } else {
        alert("Không thể xử lý yêu cầu lúc này.");
      }
    } catch {
      alert("Lỗi xử lý yêu cầu!");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <RequireAuth message="Vui lòng đăng nhập để xem thông báo của bạn.">
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Bell size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Thông báo</h1>
            <p className="text-sm text-[var(--text-muted)]">
              Lời mời kết bạn và cập nhật nhóm của bạn
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="hud-card rounded-3xl p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              Đang tải thông báo...
            </p>
          </div>
        ) : requests.length === 0 ? (
          <div className="hud-card rounded-3xl p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              Bạn không có thông báo nào mới.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => {
              const fullName = [req.hodem, req.tenlot, req.ten]
                .filter(Boolean)
                .join(" ");
              const isBusy = processingId === req.sender_id;

              return (
                <div
                  key={req.sender_id}
                  className="hud-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--avatar-background)] font-bold text-[var(--avatar-text)]">
                      {req.ten.charAt(0).toUpperCase()}
                    </div>
                    <p className="text-sm text-[var(--text)]">
                      <span className="font-semibold">{fullName}</span> đã gửi
                      cho bạn một lời mời kết bạn.
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      disabled={isBusy}
                      onClick={() => handleRespond(req.sender_id, "accepted")}
                      className="rounded-xl [background:var(--button-primary)] px-4 py-2 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90 disabled:opacity-50"
                    >
                      Chấp nhận
                    </button>
                    <button
                      disabled={isBusy}
                      onClick={() => handleRespond(req.sender_id, "rejected")}
                      className="rounded-xl border border-[var(--border)] bg-[var(--button-secondary)] px-4 py-2 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:border-[var(--border-strong)] disabled:opacity-50"
                    >
                      Từ chối
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </RequireAuth>
  );
}