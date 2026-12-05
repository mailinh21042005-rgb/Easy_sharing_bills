"use client";

import { useActionState } from "react";
import {
  completeOAuthProfile,
  type CompleteProfileState,
} from "./actions";

const initialState: CompleteProfileState = { error: null };

interface CompleteProfileFormProps {
  submitLabel?: string;
  initialValues: {
    hodem: string;
    tenlot: string;
    ten: string;
    username: string;
    dienthoai: string;
  };
}

export default function CompleteProfileForm({
  submitLabel = "Hoàn tất hồ sơ",
  initialValues,
}: CompleteProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    completeOAuthProfile,
    initialState,
  );

  return (
    <form action={formAction} className="mt-6 grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
        Họ
        <input
          name="hodem"
          defaultValue={initialValues.hodem}
          maxLength={20}
          autoComplete="family-name"
          required
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
        Tên lót
        <input
          name="tenlot"
          defaultValue={initialValues.tenlot}
          maxLength={20}
          required
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
        Tên
        <input
          name="ten"
          defaultValue={initialValues.ten}
          maxLength={10}
          autoComplete="given-name"
          required
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
        Tên đăng nhập
        <input
          name="username"
          defaultValue={initialValues.username}
          maxLength={50}
          autoComplete="username"
          required
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
        Số điện thoại
        <input
          name="dienthoai"
          type="tel"
          inputMode="numeric"
          defaultValue={initialValues.dienthoai}
          maxLength={10}
          autoComplete="tel"
          required
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
        />
      </label>

      {state.error && (
        <p
          role="alert"
          className="rounded-xl bg-red-100 p-3 text-center text-sm text-red-600"
        >
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-full [background:var(--button-primary)] py-3.5 text-sm font-semibold text-[var(--button-primary-text)] transition enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Đang lưu..." : submitLabel}
      </button>
    </form>
  );
}
