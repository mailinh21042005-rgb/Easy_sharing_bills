"use client";

import Link from "next/link";
import { Home } from "pulsoicon-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-6 py-12">
      <div className="hud-card w-full rounded-[32px] p-8 text-center sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">
          404 • Not Found
        </p>
        <h1 className="mt-3 text-3xl font-bold text-[var(--text)]">
          Không tìm thấy trang này
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
          Đường dẫn không tồn tại hoặc tính năng đang trong quá trình hoàn
          thiện.
        </p>

        <div className="mt-7 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-6 py-3 text-sm font-semibold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-90"
          >
            <Home size={18} />
            <span>Quay về trang chủ</span>
          </Link>
        </div>
      </div>
    </main>
  );
}