"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ReputationAlertItem {
  id: number;
  isPersonal: boolean;
  subjectName: string;
  groupName: string | null;
  score: number;
  createdAt: string;
  readAt: string | null;
}

export default function ReputationNotifications() {
  const [items, setItems] = useState<ReputationAlertItem[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const loadVersion = useRef(0);

  const loadAlerts = useCallback(async (signal: AbortSignal) => {
    const version = ++loadVersion.current;
    try {
      const res = await fetch("/api/notifications/reputation", {
        cache: "no-store",
        signal,
      });
      if (!res.ok) throw new Error("Không thể tải cảnh báo uy tín.");
      const data: ReputationAlertItem[] = await res.json();
      if (!signal.aborted && version === loadVersion.current) {
        setItems(data);
        setError("");
      }
    } catch {
      if (!signal.aborted && version === loadVersion.current) {
        setError("Không thể tải cảnh báo uy tín.");
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => void loadAlerts(controller.signal);
    refresh();
    const timer = window.setInterval(refresh, 8000);
    window.addEventListener("refreshNavbarNotif", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("refreshNavbarNotif", refresh);
    };
  }, [loadAlerts]);

  async function markRead(id: number) {
    setBusyId(id);
    try {
      const res = await fetch("/api/notifications/reputation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Không thể đánh dấu cảnh báo đã đọc.");

      // Invalidate any GET started before this change.
      loadVersion.current++;
      setItems((old) =>
        old.map((item) =>
          item.id === id ? { ...item, readAt: new Date().toISOString() } : item
        )
      );
      setError("");
      window.dispatchEvent(new Event("refreshNavbarNotif"));
    } catch {
      setError("Không thể đánh dấu cảnh báo đã đọc.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0 && !error) return null;

  return (
    <section className="space-y-3" aria-label="Cảnh báo uy tín thanh toán">
      {error && <p role="alert" className="text-sm text-(--danger)">{error}</p>}
      {items.map((item) => (
        <article key={item.id} className="hud-card rounded-2xl p-4">
          <h2 className="font-semibold text-(--text)">Cảnh báo uy tín thanh toán</h2>
          <p className="mt-2 text-sm text-(--text)">
            {item.isPersonal
              ? `Điểm uy tín của bạn đã giảm xuống ${item.score}. Vui lòng chú ý thanh toán đúng hạn.`
              : `Thành viên ${item.subjectName} trong nhóm ${item.groupName ?? ""} có điểm uy tín ${item.score}. Hãy cân nhắc khi chia sẻ chi phí.`}
          </p>
          <time
            dateTime={item.createdAt}
            className="mt-2 block text-xs text-(--text-muted)"
          >
            {new Date(item.createdAt).toLocaleString("vi-VN")}
          </time>
          {!item.readAt && (
            <button
              type="button"
              disabled={busyId !== null}
              onClick={() => void markRead(item.id)}
              className="mt-3 rounded-xl border border-(--border) px-3 py-2 text-sm text-(--text) transition hover:border-(--primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary) disabled:opacity-50"
            >
              {busyId === item.id ? "Đang cập nhật..." : "Đánh dấu đã đọc"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
