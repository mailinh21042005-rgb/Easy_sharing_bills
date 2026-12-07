"use client";

import { useEffect, useState } from "react";
import { Calendar, Check, Settings, Wallet } from "pulsoicon-react";

const STORAGE_KEY = "share_money_payday_day";

function getPaydayStats(paydayDay: number) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const makeTargetDate = (year: number, month: number) => {
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(paydayDay, lastDayOfMonth));
  };

  let nextPayday = makeTargetDate(today.getFullYear(), today.getMonth());
  let prevPayday = makeTargetDate(today.getFullYear(), today.getMonth() - 1);

  if (today > nextPayday) {
    prevPayday = nextPayday;
    nextPayday = makeTargetDate(today.getFullYear(), today.getMonth() + 1);
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysLeft = Math.round(
    (nextPayday.getTime() - today.getTime()) / msPerDay
  );
  const totalCycleDays = Math.max(
    1,
    Math.round((nextPayday.getTime() - prevPayday.getTime()) / msPerDay)
  );
  const progress =
    daysLeft === 0
      ? 100
      : Math.min(
          99,
          Math.max(
            5,
            Math.round(((totalCycleDays - daysLeft) / totalCycleDays) * 100)
          )
        );

  return {
    daysLeft,
    progress,
    nextDateText: nextPayday.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    }),
  };
}

export default function PaydayCountdown() {
  const [paydayDay, setPaydayDay] = useState(5);
  const [draftDay, setDraftDay] = useState("5");
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 31) {
          setPaydayDay(parsed);
          setDraftDay(String(parsed));
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const { daysLeft, progress, nextDateText } = getPaydayStats(paydayDay);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.min(31, Math.max(1, Number(draftDay) || 5));
    setPaydayDay(parsed);
    setDraftDay(String(parsed));
    localStorage.setItem(STORAGE_KEY, String(parsed));
    setIsEditing(false);
  };

  const moodText =
    daysLeft === 0
      ? "Ting ting! Hôm nay có lương rồi, bung lụa nhẹ nhàng thôi nha!"
      : daysLeft <= 3
        ? "Sắp tới đích rồi, ráng giữ ví thêm vài hôm nữa!"
        : daysLeft <= 10
          ? "Chưa tới nửa tháng nữa đâu, chi tiêu vừa tay là đẹp."
          : "Mới qua kỳ lương không lâu, chia bill đều tay kẻo hụt nha.";

  return (
    <section className="hud-card rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Wallet size={18} />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-bold leading-snug text-[var(--text)]">
              Đếm ngược ngày lương
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Kỳ tới: ngày {nextDateText}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing((prev) => !prev)}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
        >
          <Settings size={13} />
          <span>{isEditing ? "Đóng" : `Ngày ${paydayDay}`}</span>
        </button>
      </div>

      {isEditing && (
        <form
          onSubmit={handleSave}
          className="mt-4 flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-3"
        >
          <Calendar size={15} className="shrink-0 text-[var(--primary)]" />
          <label
            htmlFor="payday-input"
            className="text-xs font-medium text-[var(--text)]"
          >
            Ngày nhận lương:
          </label>
          <input
            id="payday-input"
            type="number"
            min={1}
            max={31}
            value={draftDay}
            onChange={(e) => setDraftDay(e.target.value)}
            className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-center text-sm font-semibold text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1 rounded-lg [background:var(--button-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
          >
            <Check size={14} />
            <span>Lưu</span>
          </button>
        </form>
      )}

      <div className="my-3.5 flex items-baseline gap-2">
        <span className="text-4xl font-bold tracking-tight text-[var(--primary)]">
          {daysLeft}
        </span>
        <span className="text-sm font-semibold text-[var(--text-muted)]">
          {daysLeft === 0 ? "ngày — Hôm nay luôn!" : "ngày nữa có lương"}
        </span>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>Tiến độ chu kỳ</span>
          <span className="font-semibold text-[var(--text)]">{progress}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full border border-[var(--border)] bg-[var(--surface-soft)]">
          <div
            className="h-full rounded-full [background:var(--button-primary)] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {moodText}
        </p>
      </div>
    </section>
  );
}