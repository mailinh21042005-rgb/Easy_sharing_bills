"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type DailyStat = {
  date: string;
  users: number;
  friends: number;
  groups: number;
};

type Props = {
  data: DailyStat[];
  year: number;
};

type ChartPoint = {
  key: string;
  label: string;
  fullLabel: string;
  users: number;
  friends: number;
  groups: number;
};

const SERIES = [
  {
    key: "users",
    label: "Người dùng",
    color: "#3B82F6",
    barClass: "bg-blue-500",
  },
  {
    key: "friends",
    label: "Bạn bè",
    color: "#10B981",
    barClass: "bg-emerald-500",
  },
  {
    key: "groups",
    label: "Nhóm",
    color: "#A855F7",
    barClass: "bg-purple-500",
  },
] as const;

const MONTHS = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

export default function AdminGrowthChart({ data, year }: Props) {
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedYear, setSelectedYear] = useState<number>(year);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);

  const yearDropdownRef = useRef<HTMLDivElement>(null);

  // Danh sách năm có trong dữ liệu
  const availableYears = useMemo(() => {
    const years = new Set<number>([year]);

    data.forEach((item) => {
      const y = Number(item.date.slice(0, 4));

      if (!Number.isNaN(y)) {
        years.add(y);
      }
    });

    return Array.from(years).sort((a, b) => b - a);
  }, [data, year]);

  // Đóng dropdown khi bấm ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!isYearDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        yearDropdownRef.current &&
        !yearDropdownRef.current.contains(event.target as Node)
      ) {
        setIsYearDropdownOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsYearDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isYearDropdownOpen]);

  // Xử lý dữ liệu biểu đồ
  const chartData = useMemo<ChartPoint[]>(() => {
    if (selectedMonth === "all") {
      return MONTHS.map((monthName, index) => {
        const monthNum = String(index + 1).padStart(2, "0");
        const prefix = `${selectedYear}-${monthNum}-`;

        const rows = data.filter((item) =>
          item.date.startsWith(prefix)
        );

        return {
          key: `${selectedYear}-${monthNum}`,
          label: `T${index + 1}`,
          fullLabel: `${monthName}/${selectedYear}`,
          users: rows.reduce((sum, item) => sum + item.users, 0),
          friends: rows.reduce((sum, item) => sum + item.friends, 0),
          groups: rows.reduce((sum, item) => sum + item.groups, 0),
        };
      });
    }

    const month = selectedMonth.padStart(2, "0");

    return data
      .filter((item) =>
        item.date.startsWith(`${selectedYear}-${month}-`)
      )
      .map((item) => {
        const [, m, d] = item.date.split("-");

        return {
          key: item.date,
          label: String(Number(d)),
          fullLabel: `Ngày ${Number(d)}/${Number(m)}/${selectedYear}`,
          users: item.users,
          friends: item.friends,
          groups: item.groups,
        };
      });
  }, [data, selectedMonth, selectedYear]);

  const maxValue = Math.max(
    1,
    ...chartData.flatMap((item) => [
      item.users,
      item.friends,
      item.groups,
    ])
  );

  const yTicks = useMemo(() => {
    const step = Math.max(1, Math.ceil(maxValue / 4));
    const niceMax = Math.ceil(maxValue / step) * step;
    const ticks: number[] = [];

    for (let v = niceMax; v >= 0; v -= step) {
      ticks.push(v);
    }

    return { ticks, max: niceMax };
  }, [maxValue]);

  const totals = useMemo(
    () => ({
      users: chartData.reduce((sum, item) => sum + item.users, 0),
      friends: chartData.reduce((sum, item) => sum + item.friends, 0),
      groups: chartData.reduce((sum, item) => sum + item.groups, 0),
    }),
    [chartData]
  );

  // Chỉ số nhanh
  const miniStats = useMemo(() => {
    const grandTotal = totals.users + totals.friends + totals.groups;
    const periodCount = chartData.length || 1;
    const average = grandTotal / periodCount;

    let peakLabel = "—";
    let peakValue = 0;

    chartData.forEach((item) => {
      const sum = item.users + item.friends + item.groups;

      if (sum > peakValue) {
        peakValue = sum;
        peakLabel =
          selectedMonth === "all" ? item.label : `Ngày ${item.label}`;
      }
    });

    return {
      grandTotal,
      average: Number.isInteger(average)
        ? String(average)
        : average.toFixed(1),
      peakLabel,
      peakValue,
    };
  }, [chartData, selectedMonth, totals]);

  return (
    <section className="hud-card flex-1 rounded-3xl p-5 sm:p-6">
      {/* Tiêu đề */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            Thống kê tăng trưởng hệ thống
          </h2>

          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {selectedMonth === "all"
              ? "Tổng số người dùng, bạn bè và nhóm mới theo từng tháng"
              : "Số lượng người dùng, bạn bè và nhóm được tạo mới mỗi ngày"}
          </p>
        </div>

        {/* Dropdown chọn năm */}
        <div className="relative" ref={yearDropdownRef}>
          <button
            type="button"
            onClick={() =>
              setIsYearDropdownOpen((prev) => !prev)
            }
            aria-expanded={isYearDropdownOpen}
            aria-haspopup="listbox"
            aria-label="Chọn năm thống kê"
            className="flex min-w-[105px] items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)] focus:outline-none"
          >
            {selectedYear}

            <svg
              className={`h-4 w-4 text-[var(--text-muted)] transition-transform duration-200 ${
                isYearDropdownOpen ? "rotate-180" : ""
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {isYearDropdownOpen && (
            <div
              role="listbox"
              aria-label="Chọn năm thống kê"
              className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-white py-2 shadow-[0_8px_30px_var(--shadow)] dark:bg-[#121218]"
            >
              <p className="px-4 py-2 text-xs font-semibold text-[var(--text-muted)]">
                Chọn năm thống kê
              </p>

              <div className="mx-3 my-1 h-px bg-[var(--border)]" />

              {availableYears.map((y) => (
                <button
                  key={y}
                  type="button"
                  role="option"
                  aria-selected={selectedYear === y}
                  onClick={() => {
                    setSelectedYear(y);
                    setIsYearDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--surface-soft)] ${
                    selectedYear === y
                      ? "text-[var(--primary)]"
                      : "text-[var(--text)]"
                  }`}
                >
                  <span>{y}</span>

                  {selectedYear === y && (
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bộ lọc tháng */}
      <div className="mt-5">
        <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
          Chọn khoảng thời gian
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedMonth("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none ${
              selectedMonth === "all"
                ? "border border-transparent bg-[var(--primary)] text-white shadow-sm"
                : "border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            }`}
          >
            Tất cả
          </button>

          {MONTHS.map((month, index) => {
            const value = String(index + 1);
            const isSelected = selectedMonth === value;

            return (
              <button
                key={value}
                type="button"
                onClick={() => setSelectedMonth(value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus:outline-none ${
                  isSelected
                    ? "border border-transparent bg-[var(--primary)] text-white shadow-sm"
                    : "border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                }`}
              >
                {month}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chú thích */}
      <div className="mb-4 mt-6 flex flex-wrap gap-x-5 gap-y-2">
        {SERIES.map((series) => (
          <div key={series.key} className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${series.barClass}`}
            />

            <span className="text-xs text-[var(--text-muted)]">
              {series.label}
            </span>
          </div>
        ))}
      </div>

      {/* Biểu đồ */}
      <div className="w-full">
        {chartData.length > 0 ? (
          <div className="relative flex h-60 w-full gap-2 pt-6 sm:gap-3">
            {/* Trục Y */}
            <div className="flex h-full shrink-0 flex-col justify-between pb-6 text-right text-[10px] text-[var(--text-muted)] sm:text-[11px]">
              {yTicks.ticks.map((tick) => (
                <span
                  key={tick}
                  className="leading-none tabular-nums"
                >
                  {tick}
                </span>
              ))}
            </div>

            {/* Khu vực biểu đồ */}
            <div className="relative min-w-0 flex-1">
              {/* Đường kẻ ngang */}
              <div className="pointer-events-none absolute inset-x-0 bottom-6 top-0 flex flex-col justify-between">
                {yTicks.ticks.map((tick) => (
                  <div
                    key={tick}
                    className={`w-full border-t ${
                      tick === 0
                        ? "border-[var(--border-strong)]"
                        : "border-dashed border-[var(--border)]"
                    }`}
                  />
                ))}
              </div>

              {/* Các nhóm cột */}
              <div className="relative flex h-full items-end gap-0.5 sm:gap-1">
                {chartData.map((item) => {
                  const hasData =
                    item.users > 0 ||
                    item.friends > 0 ||
                    item.groups > 0;

                  return (
                    <div
                      key={item.key}
                      className="group relative z-0 flex h-full min-w-0 flex-1 flex-col items-center justify-end hover:z-30"
                    >
                      {/* Tooltip nền trắng */}
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-[100] mb-3 hidden w-52 -translate-x-1/2 rounded-xl border border-gray-200 bg-white px-3 py-3 text-xs shadow-[0_8px_30px_rgba(0,0,0,0.18)] group-hover:block">
                        <p className="mb-2 border-b border-gray-200 pb-2 font-bold text-gray-900">
                          {item.fullLabel}
                        </p>

                        <div className="space-y-2">
                          {SERIES.map((series) => (
                            <div
                              key={series.key}
                              className="flex items-center justify-between gap-3"
                            >
                              <span className="flex items-center gap-2 whitespace-nowrap text-gray-600">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${series.barClass}`}
                                />
                                {series.label}
                              </span>

                              <span className="font-bold tabular-nums text-gray-900">
                                {item[series.key].toLocaleString("vi-VN")}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Cột */}
                      <div className="flex h-[calc(100%-24px)] w-full items-end justify-center gap-[2px] rounded-t-lg px-0.5 transition group-hover:bg-[var(--surface-soft)]">
                        {SERIES.map((series) => {
                          const value = item[series.key];
                          const heightPercent =
                            (value / yTicks.max) * 100;

                          return (
                            <div
                              key={series.key}
                              className={`min-w-0 w-full max-w-[10px] rounded-t-sm transition-all duration-300 ${
                                value > 0
                                  ? `${series.barClass} opacity-90 group-hover:opacity-100`
                                  : "bg-[var(--border)]/40"
                              }`}
                              style={{
                                height:
                                  value > 0
                                    ? `${heightPercent}%`
                                    : "2px",
                              }}
                            />
                          );
                        })}
                      </div>

                      {/* Nhãn trục X */}
                      <span
                        className={`mt-2 h-4 text-[9px] leading-none tabular-nums sm:text-[11px] ${
                          hasData
                            ? "font-semibold text-[var(--text)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-56 items-center justify-center text-sm text-[var(--text-muted)]">
            Không có dữ liệu trong khoảng thời gian này.
          </div>
        )}
      </div>

      {/* Tổng kết */}
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-5">
        {SERIES.map((series) => (
          <div key={series.key}>
            <p className="text-xs leading-5 text-[var(--text-muted)]">
              {series.label}
            </p>

            <p
              className="mt-1 text-lg font-bold tabular-nums sm:text-xl"
              style={{ color: series.color }}
            >
              {totals[series.key].toLocaleString("vi-VN")}
            </p>
          </div>
        ))}
      </div>

      {/* 3 ô chỉ số nhanh */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3">
          <p className="text-xs text-[var(--text-muted)]">
            {selectedMonth === "all" ? "Tháng cao nhất" : "Ngày cao nhất"}
          </p>
          <p className="mt-1 text-base font-bold text-[var(--text)]">
            {miniStats.peakLabel}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {miniStats.peakValue > 0
              ? `${miniStats.peakValue.toLocaleString("vi-VN")} bản lưu mới`
              : "Chưa có dữ liệu"}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3">
          <p className="text-xs text-[var(--text-muted)]">
            {selectedMonth === "all" ? "Trung bình dữ liệu mới / tháng" : "Trung bình dữ liệu mới / ngày"}
          </p>
          <p className="mt-1 text-base font-bold tabular-nums text-[var(--text)]">
            {miniStats.average}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {selectedMonth === "all"
              ? "Tính trên 12 tháng"
              : `Tính trên ${chartData.length} ngày`}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3">
          <p className="text-xs text-[var(--text-muted)]">
            Tổng bản lưu mới
          </p>
          <p className="mt-1 text-base font-bold tabular-nums text-[var(--text)]">
            {miniStats.grandTotal.toLocaleString("vi-VN")}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            Người dùng, bạn bè và nhóm
          </p>
        </div>
      </div>
    </section>
  );
}