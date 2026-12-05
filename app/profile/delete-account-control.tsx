"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  deleteAccount,
  type AccountDeletionState,
} from "./delete-account-actions";

const initialState: AccountDeletionState = {
  error: null,
  success: false,
};

export default function DeleteAccountControl() {
  const [state, setState] = useState(initialState);
  const [isPending, startTransition] = useTransition();
  const { refetch } = authClient.useSession();
  const router = useRouter();

  return (
    <section className="mt-6 rounded-3xl border border-red-500/40 bg-[var(--surface)] p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-bold text-red-600">Xóa tài khoản</h2>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Tài khoản sẽ được ẩn danh và đăng xuất khỏi tất cả thiết bị. Tin nhắn
        cũ sẽ đổi thành “Tin nhắn đã bị xóa”, avatar trở về mặc định. Bạn cần
        chuyển quyền sở hữu hoặc xóa nhóm và hóa đơn của mình trước.
      </p>

      <form
        className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          setState(initialState);

          startTransition(async () => {
            const result = await deleteAccount(formData);
            setState(result);
            if (result.success) {
              localStorage.removeItem("token");
              localStorage.removeItem("user");
              await refetch({ query: { disableCookieCache: true } });
              router.replace("/login");
              router.refresh();
            }
          });
        }}
      >
        <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
          Nhập chính xác <span className="font-bold">XÓA TÀI KHOẢN</span> để
          xác nhận
          <input
            name="confirmation"
            autoComplete="off"
            required
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-red-500"
          />
        </label>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Đang xóa..." : "Xóa tài khoản"}
        </button>
      </form>

      {state.error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-700/95 p-3 text-sm text-white"
        >
          {state.error}
        </p>
      )}
    </section>
  );
}
