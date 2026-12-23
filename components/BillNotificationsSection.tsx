"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bell, Check, Users, Wallet } from "pulsoicon-react";

interface BillNotificationItem {
  id: number;
  type: "BILL_CREATED" | "BILL_DUE_REMINDER";
  title: string;
  message: string;
  amount: number | null;
  dueDate: string | null;
  isRead: boolean;
  createdAt: string;
  billId: number | null;
  groupId: number | null;
  groupName: string | null;
  isPaid: boolean;
}

function formatVND(amount: number): string {
  return `₫${Math.round(amount).toLocaleString("vi-VN")}`;
}

function formatDateTimeVN(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour12: false,
  }).format(date);
}

export default function BillNotificationsSection() {
  const [items, setItems] = useState<BillNotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/bills", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Không thể tải thông báo hóa đơn.");
      }
      setItems(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Lỗi kết nối khi tải thông báo hóa đơn."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const unreadCount = items.filter((it) => !it.isRead).length;

  const notifyNavbar = () => {
    window.dispatchEvent(new Event("refreshNavbarNotif"));
  };

  const handleMarkRead = async (id: number) => {
    setBusyKey(`read-${id}`);
    try {
      const res = await fetch("/api/notifications/bills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Không thể đánh dấu đã đọc.");
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, isRead: true } : it))
      );
      notifyNavbar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã có lỗi xảy ra.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleMarkAllRead = async () => {
    setBusyKey("read-all");
    try {
      const res = await fetch("/api/notifications/bills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      if (!res.ok) throw new Error("Không thể đánh dấu tất cả đã đọc.");
      setItems((prev) => prev.map((it) => ({ ...it, isRead: true })));
      notifyNavbar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã có lỗi xảy ra.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleMarkPaid = async (billId: number) => {
    setBusyKey(`pay-${billId}`);
    try {
      const res = await fetch(`/api/bills/${billId}/pay`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Không thể xác nhận đã chuyển tiền.");
      }
      setItems((prev) =>
        prev.map((it) =>
          it.billId === billId ? { ...it, isPaid: true, isRead: true } : it
        )
      );
      notifyNavbar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã có lỗi xảy ra.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section className="rounded-3xl border border-(--border) bg-(--surface) p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet size={18} className="text-(--primary)" />
          <h2 className="text-lg font-bold text-(--text)">
            Thông báo hóa đơn &amp; nhắc hạn
          </h2>
          {unreadCount > 0 && (
            <span className="rounded-full bg-(--danger-soft) px-2 py-0.5 text-xs font-bold text-(--danger)">
              {unreadCount} mới
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busyKey === "read-all"}
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--surface-soft) px-3 py-1.5 text-xs font-semibold text-(--primary) transition hover:border-(--border-strong) disabled:opacity-50"
          >
            <Check size={14} />
            <span>Đánh dấu tất cả đã đọc</span>
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-(--danger) bg-(--danger-soft) px-3.5 py-2 text-xs font-medium text-(--danger)"
        >
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="py-8 text-center text-sm text-(--text-muted)">
          Đang tải thông báo hóa đơn...
        </p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-(--border) py-10 text-center">
          <Bell size={22} className="text-(--text-muted)" />
          <p className="mt-2 text-sm font-semibold text-(--text)">
            Chưa có thông báo hóa đơn nào
          </p>
          <p className="mt-0.5 text-xs text-(--text-muted)">
            Thông báo chia bill mới và nhắc hạn trước 1 tiếng sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isReminder = item.type === "BILL_DUE_REMINDER";

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition ${
                  item.isRead
                    ? "border-(--border) bg-(--surface-soft)"
                    : "border-(--primary)/40 bg-(--primary-soft)/30"
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isReminder
                            ? "bg-(--warning-soft) text-(--warning)"
                            : "bg-(--primary-soft) text-(--primary)"
                        }`}
                      >
                        {isReminder ? (
                          <AlertTriangle size={12} />
                        ) : (
                          <Bell size={12} />
                        )}
                        <span>{isReminder ? "Nhắc hạn trả" : "Hóa đơn mới"}</span>
                      </span>

                      {item.groupName && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-(--border) bg-(--surface) px-2 py-0.5 text-[11px] font-medium text-(--text-muted)">
                          <Users size={11} />
                          <span>{item.groupName}</span>
                        </span>
                      )}

                      {item.isPaid && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-(--success-soft) px-2 py-0.5 text-[11px] font-bold text-(--success)">
                          <Check size={12} />
                          <span>Đã chuyển tiền</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-(--text)">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-(--text-muted)">
                      {item.message}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-(--text-muted)">
                      <span>Gửi lúc: {formatDateTimeVN(item.createdAt)}</span>
                      {item.dueDate && (
                        <span>Hạn: {formatDateTimeVN(item.dueDate)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    {item.amount !== null && item.amount > 0 && (
                      <span className="text-base font-bold text-(--primary)">
                        {formatVND(item.amount)}
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isPaid && item.billId !== null && (
                        <button
                          type="button"
                          disabled={busyKey === `pay-${item.billId}`}
                          onClick={() => handleMarkPaid(item.billId!)}
                          className="inline-flex items-center gap-1 rounded-full [background:var(--button-primary)] px-3 py-1.5 text-xs font-bold text-(--button-primary-text) transition hover:opacity-95 disabled:opacity-50"
                        >
                          <Check size={13} />
                          <span>Đã chuyển tiền</span>
                        </button>
                      )}

                      {!item.isRead && (
                        <button
                          type="button"
                          disabled={busyKey === `read-${item.id}`}
                          onClick={() => handleMarkRead(item.id)}
                          className="rounded-full border border-(--border) bg-(--surface) px-3 py-1.5 text-xs font-semibold text-(--text-muted) transition hover:border-(--border-strong) hover:text-(--text) disabled:opacity-50"
                        >
                          Đã đọc
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}