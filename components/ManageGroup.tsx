"use client";

import { useState, useEffect } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface ManageGroupProps {
  onGroupCreated: () => void;
}

export default function ManageGroup({ onGroupCreated }: ManageGroupProps) {
  const [groupName, setGroupName] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const storedUser: { id?: unknown } = JSON.parse(userStr);
        const userId = storedUser.id;
        setCurrentUserId(
          typeof userId === "string" || typeof userId === "number"
            ? String(userId)
            : null,
        );
      } catch {
        setCurrentUserId(null);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !currentUserId) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/api/groups/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          group_name: groupName.trim(),
          created_by: currentUserId,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tạo nhóm");

      setGroupName("");
      onGroupCreated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Đã xảy ra lỗi");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold text-[var(--text)]">Tạo nhóm mới</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Đặt tên cho nhóm chi tiêu của bạn. Bạn có thể thêm bạn bè sau khi tạo.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--text)]">
            Tên nhóm
          </label>
          <input
            type="text"
            required
            placeholder="Ví dụ: Đi Đà Lạt, Ăn lẩu cuối tuần..."
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-[var(--button-primary)] py-3 text-sm font-semibold text-[var(--button-primary-text)] transition hover:bg-[var(--button-primary-hover)] disabled:opacity-50"
        >
          {isSubmitting ? "Đang tạo..." : "Tạo nhóm"}
        </button>
      </form>
    </div>
  );
}