"use client";

import { useEffect, useState } from "react";
import { Bell, Check } from "pulsoicon-react";
import RequireAuth from "@/components/RequireAuth";
import UserAvatar from "@/components/UserAvatar";
import { authClient } from "@/lib/auth-client";
import BillNotificationsSection from "@/components/BillNotificationsSection";
import ReputationNotifications from "@/components/ReputationNotifications";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface FriendNotificationItem {
  sender_id: string;
  hodem?: string | null;
  tenlot?: string | null;
  ten: string;
  avatar?: string | null;
  status?: "PENDING" | "ACCEPTED";
  created_at?: string;
}

function formatRelativeTime(dateString?: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "Vừa xong";

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  const isSameDay =
    now.getDate() === date.getDate() &&
    now.getMonth() === date.getMonth() &&
    now.getFullYear() === date.getFullYear();

  if (diffInHours < 24 && isSameDay) return `${diffInHours} giờ trước`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    yesterday.getDate() === date.getDate() &&
    yesterday.getMonth() === date.getMonth() &&
    yesterday.getFullYear() === date.getFullYear();

  if (isYesterday) return "Hôm qua";

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${Math.max(1, diffInDays)} ngày trước`;

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function NotificationsPage() {
  const { data: session, isPending } = authClient.useSession();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;
  const responderName = session?.user?.ten || session?.user?.name || "";

  const [requests, setRequests] = useState<FriendNotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) return;
    let isMounted = true;

    const loadNotifications = async (showSpinner = false) => {
      if (!currentUserId) {
        if (isMounted) setIsLoading(false);
        return;
      }

      if (showSpinner && isMounted) setIsLoading(true);

      try {
        const res = await fetch(
          `${API_BASE}/api/notifications/${currentUserId}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data: Array<
            Omit<FriendNotificationItem, "sender_id"> & {
              sender_id: string | number;
            }
          > = await res.json();
          if (isMounted) {
            setRequests(
              Array.isArray(data)
                ? data.map((request) => ({
                    ...request,
                    sender_id: String(request.sender_id),
                    status:
                      request.status === "ACCEPTED" ? "ACCEPTED" : "PENDING",
                  }))
                : []
            );
          }
        }
      } catch (err) {
        console.error("Lỗi tải thông báo:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadNotifications(true);

    // Tự động đồng bộ mỗi 8 giây nếu người dùng đang mở sẵn trang Thông báo
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadNotifications(false);
      }
    }, 8000);

    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [currentUserId, isPending]);

  const handleRespond = async (
    senderId: string,
    action: "accepted" | "rejected"
  ) => {
    if (!currentUserId) return;
    setProcessingId(senderId);

    try {
      const res = await fetch(`${API_BASE}/api/friends/respond`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_id: senderId,
          receiver_id: currentUserId,
          action,
          responder_name: responderName,
        }),
      });

      if (res.ok) {
        if (action === "accepted") {
          setRequests((prev) =>
            prev.map((req) =>
              req.sender_id === senderId ? { ...req, status: "ACCEPTED" } : req
            )
          );
        } else {
          setRequests((prev) =>
            prev.filter((req) => req.sender_id !== senderId)
          );
        }
        window.dispatchEvent(new Event("refreshNavbarNotif"));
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
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-(--icon-background) text-(--icon-color)">
            <Bell size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-(--text)">Thông báo</h1>
            <p className="text-sm text-(--text-muted)">
              Hóa đơn chia tiền, nhắc hạn và lời mời kết bạn trong 30 ngày gần nhất
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Thông báo chia bill mới & nhắc hạn trước 1 tiếng due_date */}
          <BillNotificationsSection />
          {currentUserId && <ReputationNotifications key={currentUserId} />}

          {/* Thông báo lời mời kết bạn */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-(--text)">
              Lời mời kết bạn
            </h2>

            {isLoading ? (
              <div className="hud-card rounded-3xl p-8 text-center">
                <p className="text-sm text-(--text-muted)">
                  Đang tải lời mời kết bạn...
                </p>
              </div>
            ) : requests.length === 0 ? (
              <div className="hud-card rounded-3xl p-8 text-center">
                <p className="text-sm text-(--text-muted)">
                  Bạn không có lời mời kết bạn nào mới.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((req) => {
                  const fullName = [req.hodem, req.tenlot, req.ten]
                    .filter(Boolean)
                    .join(" ");
                  const isBusy = processingId === req.sender_id;
                  const isAccepted = req.status === "ACCEPTED";

                  return (
                    <div
                      key={`${req.sender_id}-${req.status}`}
                      className="hud-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        <UserAvatar
                          src={req.avatar}
                          name={fullName}
                          className="h-12 w-12 shrink-0"
                        />
                        <div>
                          {isAccepted ? (
                            <p className="text-sm text-(--text)">
                              Bạn và{" "}
                              <span className="font-semibold">{fullName}</span>{" "}
                              đã trở thành bạn bè.
                            </p>
                          ) : (
                            <p className="text-sm text-(--text)">
                              <span className="font-semibold">{fullName}</span>{" "}
                              đã gửi cho bạn một lời mời kết bạn.
                            </p>
                          )}
                          {req.created_at && (
                            <p className="mt-1 text-xs font-medium text-(--text-muted)">
                              {formatRelativeTime(req.created_at)}
                            </p>
                          )}
                        </div>
                      </div>

                      {isAccepted ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-(--success-soft) px-3.5 py-1.5 text-xs font-semibold text-(--success) sm:self-center">
                          <Check size={14} />
                          <span>Bạn bè</span>
                        </span>
                      ) : (
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleRespond(req.sender_id, "accepted")
                            }
                            className="rounded-xl [background:var(--button-primary)] px-4 py-2 text-sm font-semibold text-(--button-primary-text) transition hover:opacity-90 disabled:opacity-50"
                          >
                            Chấp nhận
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleRespond(req.sender_id, "rejected")
                            }
                            className="rounded-xl border border-(--border) bg-(--button-secondary) px-4 py-2 text-sm font-semibold text-(--button-secondary-text) transition hover:border-(--border-strong) disabled:opacity-50"
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </RequireAuth>
  );
}