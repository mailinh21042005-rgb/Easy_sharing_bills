"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { updateProfile, type ProfileFormState } from "./actions";

const initialState: ProfileFormState = { error: null };

interface ProfileFormProps {
  isAdmin: boolean;
  initialValues: {
    email: string;
    hodem: string;
    tenlot: string;
    ten: string;
    username: string;
    dienthoai: string;
    diaChi: string;
    isDiaChiPublic: boolean;
    soTaiKhoan: string;
    isSoTaiKhoanPublic: boolean;
    nganHang: string;
    isNganHangPublic: boolean;
  };
}

const inputClassName =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]";

const privacyToggleStyle = {
  width: "78px",
  height: "54px",
  margin: "24px 18px",
  transform: "scale(0.6)",
  transformOrigin: "left center",
  flexShrink: 0,
};

interface SakugaToggleElement extends HTMLElement {
  readonly checked: boolean;
}

function RequiredMarker() {
  return (
    <span aria-hidden="true" className="ml-1 text-[var(--danger)]">
      *
    </span>
  );
}

export default function ProfileForm({
  initialValues,
  isAdmin,
}: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfile,
    initialState,
  );

  const [isEditing, setIsEditing] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const [privacy, setPrivacy] = useState({
    isDiaChiPublic: initialValues.isDiaChiPublic,
    isSoTaiKhoanPublic: initialValues.isSoTaiKhoanPublic,
    isNganHangPublic: initialValues.isNganHangPublic,
  });

  useEffect(() => {
    if (isAdmin) return;

    const toggles =
      formRef.current?.querySelectorAll<SakugaToggleElement>(
        "sakuga-toggle",
      );

    if (!toggles) return;

    const cleanups = Array.from(toggles, (toggle) => {
      const handleChange = () => {
        const checked = toggle.checked;
        const name = toggle.getAttribute("name");

        if (name === "isDiaChiPublic") {
          setPrivacy((current) => ({
            ...current,
            isDiaChiPublic: checked,
          }));
        } else if (name === "isSoTaiKhoanPublic") {
          setPrivacy((current) => ({
            ...current,
            isSoTaiKhoanPublic: checked,
          }));
        } else if (name === "isNganHangPublic") {
          setPrivacy((current) => ({
            ...current,
            isNganHangPublic: checked,
          }));
        }
      };

      toggle.addEventListener("change", handleChange);

      return () =>
        toggle.removeEventListener("change", handleChange);
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [isAdmin]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className={`grid gap-6 ${
        isAdmin
          ? "grid-cols-1"
          : "lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.75fr)]"
      }`}
    >
      {/* THÔNG TIN CÁ NHÂN */}
      <section className="hud-card rounded-3xl p-5 sm:p-7">
        <h2 className="border-b border-[var(--border)] pb-4 text-lg font-bold text-[var(--text)]">
          Thông tin cá nhân
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)] sm:col-span-2">
            <span className="inline-flex items-center">
              Email
              <RequiredMarker />
            </span>

            <input
              type="email"
              value={initialValues.email}
              readOnly
              className={`${inputClassName} cursor-not-allowed opacity-70`}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            <span className="inline-flex items-center">
              Họ
              <RequiredMarker />
            </span>

            <input
              name="hodem"
              defaultValue={initialValues.hodem}
              maxLength={20}
              autoComplete="family-name"
              required
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            Tên lót

            <input
              name="tenlot"
              defaultValue={initialValues.tenlot}
              maxLength={20}
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            <span className="inline-flex items-center">
              Tên
              <RequiredMarker />
            </span>

            <input
              name="ten"
              defaultValue={initialValues.ten}
              maxLength={10}
              autoComplete="given-name"
              required
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            <span className="inline-flex items-center">
              Tên đăng nhập
              <RequiredMarker />
            </span>

            <input
              name="username"
              defaultValue={initialValues.username}
              maxLength={50}
              autoComplete="username"
              required
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)] sm:col-span-2">
            Số điện thoại

            <input
              name="dienthoai"
              type="tel"
              inputMode="numeric"
              defaultValue={initialValues.dienthoai}
              maxLength={10}
              autoComplete="tel"
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)] sm:col-span-2">
            Địa chỉ

            <input
              name="diaChi"
              defaultValue={initialValues.diaChi}
              maxLength={255}
              autoComplete="street-address"
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            Số tài khoản

            <input
              name="soTaiKhoan"
              defaultValue={initialValues.soTaiKhoan}
              maxLength={50}
              autoComplete="off"
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            Ngân hàng

            <input
              name="nganHang"
              defaultValue={initialValues.nganHang}
              maxLength={100}
              autoComplete="organization"
              readOnly={!isEditing}
              className={inputClassName}
            />
          </label>
        </div>

        <p className="mt-4 text-xs text-[var(--text-muted)]">
          <span className="text-[var(--danger)]">*</span> Trường bắt buộc
        </p>

        {state.error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-100 p-3 text-center text-sm text-red-600"
          >
            {state.error}
          </p>
        )}

        <button
          type="button"
          onClick={() => {
            if (isEditing) {
              formRef.current?.requestSubmit();
            } else {
              setIsEditing(true);
            }
          }}
          disabled={isPending}
          className="mt-5 w-full rounded-full [background:var(--button-primary)] py-3.5 text-sm font-semibold text-[var(--button-primary-text)] transition enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? "Đang lưu..."
            : isEditing
              ? "Lưu thay đổi"
              : "Chỉnh sửa"}
        </button>
      </section>

      {/* CHỈ USER MỚI HIỂN THỊ 2 COMPONENT NÀY */}
      {!isAdmin && (
        <aside className="space-y-6">
          {/* QUYỀN RIÊNG TƯ */}
          <section className="hud-card rounded-3xl p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[var(--text)]">
              Quyền riêng tư
            </h2>

            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Chọn thông tin nào người khác có thể xem.
            </p>

            <div className="mt-5 space-y-0">
              <div className="flex items-center justify-between gap-2 text-sm text-[var(--text)]">
                <span>Công khai địa chỉ</span>

                <sakuga-toggle
                  name="isDiaChiPublic"
                  label="Công khai địa chỉ"
                  checked={privacy.isDiaChiPublic}
                  disabled={!isEditing}
                  style={privacyToggleStyle}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-sm text-[var(--text)]">
                <span>Công khai số tài khoản</span>

                <sakuga-toggle
                  name="isSoTaiKhoanPublic"
                  label="Công khai số tài khoản"
                  checked={privacy.isSoTaiKhoanPublic}
                  disabled={!isEditing}
                  style={privacyToggleStyle}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-sm text-[var(--text)]">
                <span>Công khai tên ngân hàng</span>

                <sakuga-toggle
                  name="isNganHangPublic"
                  label="Công khai tên ngân hàng"
                  checked={privacy.isNganHangPublic}
                  disabled={!isEditing}
                  style={privacyToggleStyle}
                />
              </div>
            </div>
          </section>

          {/* TRUY CẬP NHANH */}
          <section className="hud-card rounded-3xl p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[var(--text)]">
              Truy cập nhanh
            </h2>

            <div className="mt-4 grid gap-3">
              <Link
                href="/groups"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
              >
                Nhóm của tôi
                <span aria-hidden="true" className="float-right">
                  ↗
                </span>
              </Link>

              <Link
                href="/friends"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
              >
                Bạn bè
                <span aria-hidden="true" className="float-right">
                  ↗
                </span>
              </Link>
            </div>
          </section>
        </aside>
      )}
    </form>
  );
}