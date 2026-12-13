"use client";

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  Utensils,
  Wallet,
  X,
} from "pulsoicon-react";

type WheelMode = "food" | "payer";

const DEFAULT_FOODS = [
  "Lẩu Thái",
  "Cơm tấm",
  "Bún đậu",
  "Gà rán",
  "Phở bò",
  "Trà sữa",
  "Mì cay",
  "Bánh mì",
];

const DEFAULT_PAYERS = ["Nhi", "Linh", "Minh", "Thảo"];

const SLICE_COLORS = [
  "#8b5cf6",
  "#ec4899",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#a855f7",
];

const STORAGE_KEYS: Record<WheelMode, string> = {
  food: "share_money_wheel_foods",
  payer: "share_money_wheel_payers",
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

export default function FoodWheel() {
  const [mode, setMode] = useState<WheelMode>("food");
  const [itemsByMode, setItemsByMode] = useState<Record<WheelMode, string[]>>({
    food: [],
    payer: [],
  });
  const [rotationByMode, setRotationByMode] = useState<
    Record<WheelMode, number>
  >({
    food: 0,
    payer: 0,
  });
  const [winnerByMode, setWinnerByMode] = useState<
    Record<WheelMode, string | null>
  >({
    food: null,
    payer: null,
  });

  const [inputValue, setInputValue] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);

  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Đọc danh sách đã lưu từ localStorage (giữ nguyên mảng rỗng nếu người dùng đã xóa hết)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const savedFoods = localStorage.getItem(STORAGE_KEYS.food);
        const savedPayers = localStorage.getItem(STORAGE_KEYS.payer);

        const parsedFoods = savedFoods ? JSON.parse(savedFoods) : null;
        const parsedPayers = savedPayers ? JSON.parse(savedPayers) : null;

        setItemsByMode({
          food: Array.isArray(parsedFoods) ? parsedFoods : [],
          payer: Array.isArray(parsedPayers) ? parsedPayers : [],
        });
      } catch {
        // Giữ vòng trống nếu localStorage lỗi
      }
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    };
  }, []);

  const items = itemsByMode[mode];
  const rotation = rotationByMode[mode];
  const winner = winnerByMode[mode];
  const isPayerMode = mode === "payer";

  const updateCurrentItems = (nextItems: string[]) => {
    setItemsByMode((prev) => ({ ...prev, [mode]: nextItems }));
    try {
      localStorage.setItem(STORAGE_KEYS[mode], JSON.stringify(nextItems));
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  };

  const switchMode = (nextMode: WheelMode) => {
    if (isSpinning || nextMode === mode) return;
    setMode(nextMode);
    setInputValue("");
  };

  const toggleMode = () => {
    switchMode(mode === "food" ? "payer" : "food");
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null || isSpinning) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(deltaX) >= 60) {
      toggleMode();
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isSpinning) return;
    if (items.some((it) => it.toLowerCase() === trimmed.toLowerCase())) {
      setInputValue("");
      return;
    }

    updateCurrentItems([...items, trimmed]);
    setInputValue("");
  };

  const handleRemoveItem = (index: number) => {
    if (isSpinning) return;
    const nextItems = items.filter((_, idx) => idx !== index);
    updateCurrentItems(nextItems);
    setWinnerByMode((prev) => ({ ...prev, [mode]: null }));
    if (nextItems.length === 0) {
      setRotationByMode((prev) => ({ ...prev, [mode]: 0 }));
    }
  };

  const handleClearAll = () => {
    if (isSpinning || items.length === 0) return;
    updateCurrentItems([]);
    setWinnerByMode((prev) => ({ ...prev, [mode]: null }));
    setRotationByMode((prev) => ({ ...prev, [mode]: 0 }));
  };

  const handleResetDefaults = () => {
    if (isSpinning) return;
    const defaults = isPayerMode ? DEFAULT_PAYERS : DEFAULT_FOODS;
    updateCurrentItems(defaults);
    setWinnerByMode((prev) => ({ ...prev, [mode]: null }));
  };

  const handleSpin = () => {
    if (isSpinning || items.length < 2) return;

    setIsSpinning(true);
    setWinnerByMode((prev) => ({ ...prev, [mode]: null }));

    const currentMode = mode;
    const currentItems = items;
    const sliceAngle = 360 / currentItems.length;

    // Quay ít nhất 5 vòng + góc ngẫu nhiên
    const extraDegrees = 1800 + Math.floor(Math.random() * 360);
    const nextRotation = rotationByMode[currentMode] + extraDegrees;

    setRotationByMode((prev) => ({
      ...prev,
      [currentMode]: nextRotation,
    }));

    spinTimeoutRef.current = setTimeout(() => {
      const normalized = (360 - (nextRotation % 360)) % 360;
      const winningIndex =
        Math.floor(normalized / sliceAngle) % currentItems.length;

      setWinnerByMode((prev) => ({
        ...prev,
        [currentMode]: currentItems[winningIndex],
      }));
      setIsSpinning(false);
    }, 4000);
  };

  const sliceAngle = items.length > 0 ? 360 / items.length : 360;

  return (
    <section
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="hud-card w-full overflow-hidden rounded-3xl p-4 sm:p-6 md:p-7"
    >
      {/* Header + Thanh chuyển vòng quay */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            {isPayerMode ? <Wallet size={20} /> : <Utensils size={20} />}
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--text)] sm:text-lg">
              {isPayerMode
                ? "Vòng quay Ai trả tiền?"
                : "Vòng quay Hôm nay ăn gì?"}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {isPayerMode
                ? "Thêm tên hội bạn rồi quay chốt người khao ngay tại đây"
                : "Tự thêm lựa chọn rồi quay chốt đơn — lướt ngang để đổi vòng quay"}
            </p>
          </div>
        </div>

        {/* Nút chuyển qua lại giữa 2 vòng quay */}
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <button
            type="button"
            onClick={toggleMode}
            disabled={isSpinning}
            aria-label="Vòng quay trước"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)] disabled:opacity-40 sm:h-9 sm:w-9"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <div className="inline-flex shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-1">
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => switchMode("food")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-3.5 ${
                mode === "food"
                  ? "[background:var(--button-primary)] text-[var(--button-primary-text)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Utensils size={13} />
              <span>Ăn gì</span>
            </button>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => switchMode("payer")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition sm:px-3.5 ${
                mode === "payer"
                  ? "[background:var(--button-primary)] text-[var(--button-primary-text)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Users size={13} />
              <span>Ai trả tiền</span>
            </button>
          </div>

          <button
            type="button"
            onClick={toggleMode}
            disabled={isSpinning}
            aria-label="Vòng quay tiếp theo"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)] disabled:opacity-40 sm:h-9 sm:w-9"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Nội dung chính: Trái là vòng quay, Phải là danh sách tùy chỉnh */}
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
        {/* CỘT TRÁI: Vòng quay SVG */}
        <div className="flex min-w-0 flex-col items-center lg:col-span-6">
          <div className="relative flex items-center justify-center">
            {/* Kim chỉ ở đỉnh trên */}
            <div className="absolute -top-2.5 z-20 flex flex-col items-center">
              <div className="h-0 w-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[var(--primary)] drop-shadow-md" />
            </div>

            {/* Mặt vòng quay */}
            <div className="relative h-60 w-60 max-w-full rounded-full border-4 border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-xl sm:h-72 sm:w-72">
              <svg
                viewBox="0 0 300 300"
                className={`h-full w-full ${
                  isSpinning
                    ? "transition-transform duration-[4000ms] ease-[cubic-bezier(0.17,0.67,0.12,0.99)]"
                    : ""
                }`}
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                {items.length === 0 ? (
                  <g>
                    <circle
                      cx="150"
                      cy="150"
                      r="142"
                      fill="var(--surface-soft)"
                      stroke="var(--border-strong)"
                      strokeWidth="2"
                      strokeDasharray="8 6"
                    />
                  </g>
                ) : items.length === 1 ? (
                  <g>
                    <circle
                      cx="150"
                      cy="150"
                      r="146"
                      fill={SLICE_COLORS[0]}
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="1.5"
                    />
                    <text
                      x="150"
                      y="76"
                      fill="#ffffff"
                      fontSize="13"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {items[0].length > 14
                        ? `${items[0].slice(0, 13)}…`
                        : items[0]}
                    </text>
                  </g>
                ) : (
                  items.map((label, idx) => {
                    const startAngle = idx * sliceAngle;
                    const endAngle = startAngle + sliceAngle;
                    const midAngle = startAngle + sliceAngle / 2;
                    const textPos = polarToCartesian(150, 150, 96, midAngle);
                    const color = SLICE_COLORS[idx % SLICE_COLORS.length];
                    const shortLabel =
                      label.length > 11 ? `${label.slice(0, 10)}…` : label;

                    return (
                      <g key={`${mode}-${label}-${idx}`}>
                        <path
                          d={createSlicePath(
                            150,
                            150,
                            146,
                            startAngle,
                            endAngle
                          )}
                          fill={color}
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth="1.5"
                        />
                        <text
                          x={textPos.x}
                          y={textPos.y}
                          fill="#ffffff"
                          fontSize={items.length > 8 ? "10" : "12"}
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midAngle}, ${textPos.x}, ${textPos.y})`}
                        >
                          {shortLabel}
                        </text>
                      </g>
                    );
                  })
                )}
              </svg>

              {/* Nút QUAY ở tâm vòng */}
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || items.length < 2}
                className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[var(--surface)] [background:var(--button-primary)] text-[11px] font-bold uppercase tracking-wider text-[var(--button-primary-text)] shadow-lg transition hover:scale-105 active:scale-95 disabled:opacity-50 sm:h-16 sm:w-16 sm:text-xs"
              >
                {isSpinning ? "..." : items.length === 0 ? "Trống" : "Quay"}
              </button>
            </div>
          </div>

          {/* Kết quả sau khi quay */}
          <div className="mt-4 min-h-[48px] w-full max-w-sm px-2 text-center sm:mt-5">
            {winner ? (
              <div className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--primary)]">
                <Sparkles size={16} className="shrink-0" />
                <span className="break-words">
                  {isPayerMode ? (
                    <>
                      Chốt kèo: <strong className="underline">{winner}</strong>{" "}
                      trả bill nhé!
                    </>
                  ) : (
                    <>
                      Hôm nay ăn:{" "}
                      <strong className="underline">{winner}</strong>!
                    </>
                  )}
                </span>
              </div>
            ) : (
              <p className="pt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                {isSpinning
                  ? isPayerMode
                    ? "Đang tìm đại gia thanh toán hóa đơn..."
                    : "Đang chọn món ngon cho bạn..."
                  : items.length === 0
                    ? "Vòng quay đang trống — tự thêm lựa chọn để bắt đầu"
                    : items.length === 1
                      ? "Thêm ít nhất 1 lựa chọn nữa để quay nhé"
                      : "Bấm nút Quay để bắt đầu"}
              </p>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: Quản lý danh sách món / người trả */}
        <div className="flex min-w-0 w-full flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 sm:p-5 lg:col-span-6">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {isPayerMode
                  ? `Người tham gia (${items.length})`
                  : `Danh sách món ăn (${items.length})`}
              </span>

              <div className="flex shrink-0 items-center gap-3">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={isSpinning}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--danger)] disabled:opacity-40"
                  >
                    <X size={13} />
                    <span>Xóa hết</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetDefaults}
                  disabled={isSpinning}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--primary)] disabled:opacity-40"
                >
                  <RefreshCw size={12} />
                  <span>Gợi ý</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={handleAddItem}
              className="flex w-full min-w-0 items-center gap-2"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isSpinning}
                placeholder={isPayerMode ? "Thêm tên người..." : "Thêm món..."}
                className="min-w-0 flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text)] outline-none transition focus:border-[var(--primary)] disabled:opacity-60 sm:px-4"
              />
              <button
                type="submit"
                aria-label={isPayerMode ? "Thêm người" : "Thêm món"}
                disabled={isSpinning || !inputValue.trim()}
                className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center gap-1.5 rounded-2xl [background:var(--button-primary)] text-sm font-bold text-[var(--button-primary-text)] transition hover:opacity-95 disabled:opacity-50 sm:w-auto sm:px-4"
              >
                <Plus size={18} />
                <span className="hidden sm:inline">Thêm</span>
              </button>
            </form>

            {/* Thẻ danh sách */}
            {items.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/60 px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                {isPayerMode
                  ? "Chưa có ai trong danh sách. Nhập tên ở ô trên rồi bấm + để thêm."
                  : "Chưa có món nào. Nhập tên món ở ô trên rồi bấm + để thêm."}
              </div>
            ) : (
              <div className="mt-4 flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <span
                    key={`${mode}-${item}-${idx}`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          SLICE_COLORS[idx % SLICE_COLORS.length],
                      }}
                    />
                    <span className="truncate">{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      disabled={isSpinning}
                      title="Xóa mục này"
                      aria-label={`Xóa ${item}`}
                      className="ml-0.5 shrink-0 text-[var(--text-muted)] transition hover:text-[var(--danger)] disabled:opacity-30"
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            {/* Chấm chỉ báo vị trí slide */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label="Chọn vòng quay Hôm nay ăn gì"
                onClick={() => switchMode("food")}
                className={`h-2 rounded-full transition-all ${
                  mode === "food"
                    ? "w-6 bg-[var(--primary)]"
                    : "w-2 bg-[var(--border-strong)]"
                }`}
              />
              <button
                type="button"
                aria-label="Chọn vòng quay Ai trả tiền"
                onClick={() => switchMode("payer")}
                className={`h-2 rounded-full transition-all ${
                  mode === "payer"
                    ? "w-6 bg-[var(--primary)]"
                    : "w-2 bg-[var(--border-strong)]"
                }`}
              />
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || items.length < 2}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full [background:var(--button-primary)] px-5 py-2.5 text-sm font-bold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-95 disabled:opacity-50 sm:px-6"
            >
              <Sparkles size={15} />
              <span>
                {isSpinning
                  ? "Đang quay..."
                  : isPayerMode
                    ? "Quay chọn người trả"
                    : "Quay chọn món"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}