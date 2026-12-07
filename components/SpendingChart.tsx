"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Receipt, TrendingUp } from "pulsoicon-react";
import { formatVND } from "@/components/scan-bill/types";
import {
  SavedBillRecord,
  SpendingPoint,
  buildMonthlySpending,
  buildWeeklySpending,
} from "@/lib/spending-history";

interface SpendingChartProps {
  records?: SavedBillRecord[];
  weeklyData?: SpendingPoint[];
  monthlyData?: SpendingPoint[];
}

export default function SpendingChart({
  records: externalRecords,
  weeklyData: externalWeekly,
  monthlyData: externalMonthly,
}: SpendingChartProps) {
  const hasExternalData = Boolean(
    externalRecords || externalWeekly || externalMonthly
  );

  const [dbRecords, setDbRecords] = useState<SavedBillRecord[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unauth" | "error">(
    hasExternalData ? "ready" : "loading"
  );
  const [range, setRange] = useState<"week" | "month">("week");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (hasExternalData) return;

    let isMounted = true;

    const loadBills = async () => {
      try {
        const res = await fetch("/api/bills", {
          cache: "no-store",
          credentials: "include",
        });

        if (!isMounted) return;

        if (res.status === 401) {
          setDbRecords([]);
          setStatus("unauth");
          return;
        }

        if (!res.ok) {
          setStatus("error");
          return;
        }

        const data: SavedBillRecord[] = await res.json();
        if (isMounted) {
          setDbRecords(Array.isArray(data) ? data : []);
          setStatus("ready");
        }
      } catch (err) {
        console.error("Lỗi tải dữ liệu biểu đồ chi tiêu:", err);
        if (isMounted) setStatus("error");
      }
    };

    loadBills();
    return () => {
      isMounted = false;
    };
  }, [hasExternalData]);

  const activeRecords = externalRecords ?? dbRecords;

  const weeklyData = useMemo(
    () => externalWeekly ?? buildWeeklySpending(activeRecords),
    [externalWeekly, activeRecords]
  );

  const monthlyData = useMemo(
    () => externalMonthly ?? buildMonthlySpending(activeRecords),
    [externalMonthly, activeRecords]
  );

  const data = range === "week" ? weeklyData : monthlyData;
  const total = data.reduce((sum, item) => sum + item.amount, 0);
  const totalBills = data.reduce((sum, item) => sum + item.billCount, 0);
  const maxAmount = Math.max(...data.map((d) => d.amount), 0);
  const average = data.length > 0 ? Math.round(total / data.length) : 0;

  return (
    <section className="hud-card flex h-full flex-col justify-between rounded-3xl p-6 sm:p-7">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
              <TrendingUp size={17} />
            </span>
            <h2 className="text-base font-bold text-[var(--text)]">
              Biểu đồ tổng chi
            </h2>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              {status === "loading" ? "..." : `${totalBills} hóa đơn`}
            </span>
          </div>

          <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--primary)] sm:text-4xl">
            {formatVND(total)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Trung bình {formatVND(average)} /{" "}
            {range === "week" ? "ngày" : "tuần"}
          </p>
        </div>

        {/* Tab chuyển 7 ngày / Tháng này */}
        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-1">
          <button
            type="button"
            onClick={() => setRange("week")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              range === "week"
                ? "[background:var(--button-primary)] text-[var(--button-primary-text)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            7 ngày
          </button>
          <button
            type="button"
            onClick={() => setRange("month")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              range === "month"
                ? "[background:var(--button-primary)] text-[var(--button-primary-text)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            Tháng này
          </button>
        </div>
      </div>

      {/* Cột biểu đồ */}
      <div
        className={`mt-8 grid h-52 items-end gap-2.5 sm:gap-4 ${
          range === "week" ? "grid-cols-7" : "grid-cols-4"
        }`}
      >
        {data.map((item, idx) => {
          const heightPercent =
            maxAmount > 0 && item.amount > 0
              ? Math.max(12, Math.round((item.amount / maxAmount) * 100))
              : 6;
          const isHovered = hoveredIdx === idx;
          const isHighest = maxAmount > 0 && item.amount === maxAmount;

          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group relative flex h-full flex-col items-center justify-end"
            >
              {/* Tooltip số tiền */}
              <div
                className={`pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-center text-[11px] font-semibold text-[var(--text)] shadow-md transition ${
                  isHovered
                    ? "translate-y-0 opacity-100"
                    : "translate-y-1 opacity-0"
                }`}
              >
                <p>{formatVND(item.amount)}</p>
                <p className="text-[10px] font-normal text-[var(--text-muted)]">
                  {item.detailLabel} • {item.billCount} bill
                </p>
              </div>

              {/* Thanh cột */}
              <div className="flex h-40 w-full items-end justify-center">
                <div
                  className={`w-full max-w-[44px] rounded-t-2xl rounded-b-md transition-all duration-500 ${
                    item.amount === 0
                      ? "bg-[var(--surface-soft)]"
                      : isHovered || isHighest
                        ? "[background:var(--button-primary)] shadow-[0_0_20px_var(--primary-soft)]"
                        : "bg-[var(--primary-soft)] group-hover:opacity-90"
                  }`}
                  style={{ height: `${heightPercent}%` }}
                />
              </div>

              <span
                className={`mt-2.5 text-xs font-medium transition ${
                  isHovered || isHighest
                    ? "text-[var(--primary)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Gợi ý khi chưa có hóa đơn hoặc chưa đăng nhập */}
      {status !== "loading" && total === 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
          <span>
            {status === "unauth"
              ? "Đăng nhập để xem biểu đồ chi tiêu cá nhân của bạn."
              : status === "error"
                ? "Không tải được dữ liệu chi tiêu. Hãy tải lại trang."
                : "Chưa có hóa đơn nào được lưu. Quét bill rồi bấm Lưu chi tiêu để biểu đồ tự cập nhật."}
          </span>
          {status !== "error" && (
            <Link
              href={status === "unauth" ? "/login" : "/scan-bill"}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
            >
              <Receipt size={13} />
              <span>{status === "unauth" ? "Đăng nhập" : "Quét bill ngay"}</span>
            </Link>
          )}
        </div>
      )}
    </section>
  );
}