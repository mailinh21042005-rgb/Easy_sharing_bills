"use client";

import { Receipt } from "pulsoicon-react";
import RequireAuth from "@/components/RequireAuth";

export default function ScanBillPage() {
  return (
    <RequireAuth message="Vui lòng đăng nhập để sử dụng tính năng quét bill.">
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Receipt size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Quét bill</h1>
            <p className="text-sm text-[var(--text-muted)]">
              Tải ảnh hóa đơn để tự động bóc tách và chia tiền
            </p>
          </div>
        </div>

        <div className="hud-card rounded-3xl p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            Tính năng quét hóa đơn tự động đang được kết nối API.
          </p>
        </div>
      </main>
    </RequireAuth>
  );
}