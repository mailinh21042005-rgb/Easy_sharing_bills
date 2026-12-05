"use client";

import { useState } from "react";
import Link from "next/link";
import UserAvatar from "@/components/UserAvatar";

interface DebtItem {
  id: number;
  name: string;
  avatar?: string | null;
  group: string;
  amount: number;
  type: "owed" | "owe";
  reminded?: boolean;
}

const INITIAL_DEBTS: DebtItem[] = [
  { id: 1, name: "Nọc", group: "Ăn lẩu cuối tuần", amount: 450000, type: "owed" },
  { id: 2, name: "Nhi", group: "Chuyến đi Đà Lạt", amount: 330000, type: "owed" },
  { id: 3, name: "Minh", group: "Cà phê & Đồ ăn vặt", amount: 210000, type: "owe" },
];

const RECENT_ACTIVITIES = [
  {
    id: 1,
    icon: "🍜",
    name: "Lẩu cuối tuần",
    person: "Linh đã trả",
    group: "Ăn lẩu cuối tuần",
    time: "Hôm nay, 19:20",
    amount: 600000,
  },
  {
    id: 2,
    icon: "🛒",
    name: "Hóa đơn siêu thị",
    person: "Nọc đã trả",
    group: "Chuyến đi Đà Lạt",
    time: "Hôm qua, 17:45",
    amount: 420000,
  },
  {
    id: 3,
    icon: "☕",
    name: "Cà phê và bánh",
    person: "Nhi đã trả",
    group: "Cà phê & Đồ ăn vặt",
    time: "16/10/2026",
    amount: 120000,
  },
  {
    id: 4,
    icon: "🚗",
    name: "Tiền xăng xe đi chơi",
    person: "Minh đã trả",
    group: "Chuyến đi Đà Lạt",
    time: "15/10/2026",
    amount: 350000,
  },
];

const formatVND = (value: number) =>
  `₫${Math.abs(value).toLocaleString("vi-VN")}`;

export default function HomePage() {
  const [debts, setDebts] = useState<DebtItem[]>(INITIAL_DEBTS);

  const totalOwed = debts
    .filter((d) => d.type === "owed")
    .reduce((sum, d) => sum + d.amount, 0);

  const totalOwe = debts
    .filter((d) => d.type === "owe")
    .reduce((sum, d) => sum + d.amount, 0);

  const netBalance = totalOwed - totalOwe;
  const totalFlow = totalOwed + totalOwe;
  const owedPercent = totalFlow > 0 ? Math.round((totalOwed / totalFlow) * 100) : 50;
  const owePercent = 100 - owedPercent;

  const handleAction = (id: number, type: "owed" | "owe") => {
    if (type === "owed") {
      setDebts((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, reminded: true } : item
        )
      );
    } else {
      setDebts((prev) => prev.filter((item) => item.id !== id));
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
      {/* Header gọn 1 dòng thay cho Welcome Banner cũ */}
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">
            ✦ Dashboard Tổng Quan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
            Chào bạn, chốt sổ nhẹ nhàng nhé
          </h1>
        </div>
        <p className="text-xs font-medium text-[var(--text-muted)]">
          Tháng này đã chi:{" "}
          <span className="font-bold text-[var(--text)]">₫2.450.000</span> · 3 nhóm hoạt động
        </p>
      </div>

      {/* BENTO GRID */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 1. KHỐI SỐ DƯ RÒNG (Trái trên - 7 cột) */}
        <section className="hud-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Số dư ròng (Net Balance)
              </span>
              <p
                className={`mt-2 text-4xl font-bold tracking-tight sm:text-5xl ${
                  netBalance >= 0
                    ? "text-[var(--success)]"
                    : "text-[var(--danger)]"
                }`}
              >
                {netBalance >= 0 ? "+" : "-"}
                {formatVND(netBalance)}
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                netBalance >= 0
                  ? "bg-[var(--success-soft)] text-[var(--success)]"
                  : "bg-[var(--danger-soft)] text-[var(--danger)]"
              }`}
            >
              {netBalance >= 0 ? "Đang dương" : "Đang âm"}
            </span>
          </div>

          {/* Thanh tỷ lệ Nợ bạn vs Bạn nợ */}
          <div className="mt-7">
            <div className="mb-2 flex items-center justify-between text-xs font-medium">
              <span className="text-[var(--success)]">
                Người khác nợ bạn ({owedPercent}%)
              </span>
              <span className="text-[var(--danger)]">
                Bạn đang nợ ({owePercent}%)
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-soft)] p-0.5 border border-[var(--border)]">
              <div
                className="h-full rounded-l-full bg-[var(--success)] transition-all duration-500"
                style={{ width: `${owedPercent}%` }}
              />
              <div
                className="h-full rounded-r-full bg-[var(--danger)] transition-all duration-500"
                style={{ width: `${owePercent}%` }}
              />
            </div>
          </div>

          {/* 2 chỉ số chi tiết gọn bên dưới */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Cần thu về</p>
              <p className="mt-1 text-lg font-bold text-[var(--success)]">
                +{formatVND(totalOwed)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Cần trả đi</p>
              <p className="mt-1 text-lg font-bold text-[var(--danger)]">
                -{formatVND(totalOwe)}
              </p>
            </div>
          </div>
        </section>

        {/* 2. KHỐI THAO TÁC NHANH (Phải trên - 5 cột) */}
        <section className="hud-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Thao tác nhanh
            </span>
            <p className="mt-1 text-sm text-[var(--text-soft)]">
              Chọn nhanh công cụ để tạo khoản chia mới
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3">
            <Link
              href="/scan-bill"
              className="group flex items-center justify-between rounded-2xl [background:var(--button-primary)] px-5 py-4 text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-95"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-2xl">🧾</span>
                <div>
                  <p className="text-sm font-bold">Quét Bill tự động</p>
                  <p className="text-xs opacity-85">Chụp hoặc tải ảnh hóa đơn lên</p>
                </div>
              </div>
              <span className="text-lg transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/groups"
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 transition hover:border-[var(--border-strong)]"
              >
                <span className="text-xl">➕</span>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[var(--text)]">
                    Chia theo nhóm
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Mở danh sách nhóm
                  </p>
                </div>
              </Link>

              <Link
                href="/minigames"
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 transition hover:border-[var(--border-strong)]"
              >
                <span className="text-xl">🎮</span>
                <div className="mt-3">
                  <p className="text-sm font-semibold text-[var(--text)]">
                    Quay chọn trả
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Minigame chia kèo
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* [SLOT TƯƠNG LAI]: Sau này thêm Biểu đồ chi tiêu chỉ cần chèn 1 thẻ <section className="hud-card lg:col-span-12"> ngay tại đây */}

        {/* 3. KHỐI CÔNG NỢ CẦN CHỐT (Trái dưới - 5 cột) */}
        <section className="hud-card rounded-3xl p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text)]">
              Công nợ cần chốt ({debts.length})
            </h2>
            <Link
              href="/friends"
              className="text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              Bạn bè →
            </Link>
          </div>

          {debts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] py-10 text-center">
              <span className="text-2xl">🎉</span>
              <p className="mt-2 text-sm font-semibold text-[var(--text)]">
                Sạch bóng công nợ!
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Không còn khoản nào cần tất toán.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {debts.map((item) => {
                const isOwed = item.type === "owed";
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-3.5 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        src={item.avatar}
                        name={item.name}
                        className="h-10 w-10 text-sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text)]">
                          {item.name}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {item.group}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <p
                        className={`text-sm font-bold ${
                          isOwed
                            ? "text-[var(--success)]"
                            : "text-[var(--danger)]"
                        }`}
                      >
                        {isOwed ? "+" : "-"}
                        {formatVND(item.amount)}
                      </p>

                      <button
                        onClick={() => handleAction(item.id, item.type)}
                        disabled={item.reminded}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          isOwed
                            ? item.reminded
                              ? "bg-[var(--surface)] text-[var(--text-soft)] cursor-default"
                              : "bg-[var(--success-soft)] text-[var(--success)] hover:opacity-85"
                            : "bg-[var(--danger-soft)] text-[var(--danger)] hover:opacity-85"
                        }`}
                      >
                        {isOwed
                          ? item.reminded
                            ? "Đã nhắc"
                            : "Nhắc"
                          : "Đã trả"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. KHỐI HOẠT ĐỘNG GẦN ĐÂY (Phải dưới - 7 cột) */}
        <section className="hud-card rounded-3xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text)]">
              Hoạt động gần đây
            </h2>
            <Link
              href="/notifications"
              className="text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {RECENT_ACTIVITIES.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-lg">
                    {act.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text)]">
                      {act.name}
                    </p>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {act.person} · {act.group}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-[var(--text)]">
                    {formatVND(act.amount)}
                  </p>
                  <p className="text-[11px] text-[var(--text-soft)]">
                    {act.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}