"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setUserActive } from "./actions";

type Props = {
  userId: string;
  isActive: boolean;
};

export default function UserAccountActions({
  userId,
  isActive,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    const action = isActive
      ? "vô hiệu hóa"
      : "kích hoạt lại";

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn ${action} tài khoản này không?`,
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const result = await setUserActive(userId, !isActive);

      window.alert(result.message);

      if (result.success) {
        router.refresh();
      }
    } catch {
      window.alert("Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={`whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        isActive
          ? "bg-red-500/10 text-red-500 hover:bg-red-500/20"
          : "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
      }`}
    >
      {loading
        ? "Đang xử lý..."
        : isActive
          ? "Vô hiệu hóa"
          : "Kích hoạt lại"}
    </button>
  );
}