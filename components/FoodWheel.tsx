"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, RefreshCw, Sparkles, Users, Utensils, Wallet, X } from "pulsoicon-react";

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
    food: DEFAULT_FOODS,
    payer: DEFAULT_PAYERS,
  });
  const [rotationByMode, setRotationByMode] = useState<Record<WheelMode, number>>({
    food: 0,
    payer: 0,
  });
  const [winnerByMode, setWinnerByMode] = useState<Record<WheelMode, string | null>>({
    food: null,
    payer: null,
  });

  const [inputValue, setInputValue] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);

  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  // Đọc danh sách đã tùy chỉnh từ localStorage
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const savedFoods = localStorage.getItem(STORAGE_KEYS.food);
        const savedPayers = localStorage.getItem(STORAGE_KEYS.payer);

        setItemsByMode({
          food: savedFoods ? JSON.parse(savedFoods) : DEFAULT_FOODS,
          payer: savedPayers ? JSON.parse(savedPayers) : DEFAULT_PAYERS,
        });
      } catch {
        // Giữ mặc định nếu localStorage lỗi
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
    if (isSpinning || items.length <= 2) return;
    const nextItems = items.filter((_, idx) => idx !== index);
    updateCurrentItems(nextItems);
    setWinnerByMode((prev) => ({ ...prev, [mode]: null }));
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
      className="hud-card rounded-3xl p-6 sm:p-7"
    >
      {/* Header + Thanh chuyển vòng quay */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            {isPayerMode ? <Wallet size={20} /> : <Utensils size={20} />}
          </span>
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">
              {isPayerMode ? "Ai sẽ mời mọi người đây?" : "Hôm nay ăn gì?"}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {isPayerMode
                ? "Thêm tên hội bạn rồi quay chốt người khao ngay tại đây"
                : "Chưa biết ăn gì thì để vũ trụ chọn giúp bạn nha!"}
            </p>
          </div>
        </div>

        {/* Nút chuyển qua lại giữa 2 vòng quay */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMode}
            disabled={isSpinning}
            aria-label="Vòng quay trước"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)] disabled:opacity-40"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-1">
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => switchMode("food")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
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
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)] disabled:opacity-40"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Nội dung chính: Trái là vòng quay, Phải là danh sách tùy chỉnh */}
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* CỘT TRÁI: Vòng quay SVG */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="relative flex items-center justify-center">
            {/* Kim chỉ ở đỉnh trên */}
            <div className="absolute -top-2.5 z-20 flex flex-col items-center">
              <div className="h-0 w-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[var(--primary)] drop-shadow-md" />
            </div>

            {/* Mặt vòng quay */}
            <div className="relative h-64 w-64 rounded-full border-4 border-[var(--border-strong)] bg-[var(--surface)] p-1.5 shadow-xl sm:h-72 sm:w-72">
              <svg
                viewBox="0 0 300 300"
                className={`h-full w-full ${
                  isSpinning
                    ? "transition-transform duration-[4000ms] ease-[cubic-bezier(0.17,0.67,0.12,0.99)]"
                    : ""
                }`}
                style={{ transform: `rotate(${rotation}deg)` }}
              >
                {items.map((label, idx) => {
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
                        d={createSlicePath(150, 150, 146, startAngle, endAngle)}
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
                })}
              </svg>

              {/* Nút QUAY ở tâm vòng */}
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || items.length < 2}
                className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[var(--surface)] [background:var(--button-primary)] text-xs font-bold uppercase tracking-wider text-[var(--button-primary-text)] shadow-lg transition hover:scale-105 active:scale-95 disabled:opacity-60"
              >
                {isSpinning ? "..." : "Quay"}
              </button>
            </div>
          </div>

          {/* Kết quả sau khi quay */}
          <div className="mt-5 min-h-[54px] w-full max-w-sm text-center">
            {winner ? (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--primary-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--primary)]">
                <Sparkles size={16} />
                <span>
                  {isPayerMode ? (
                    <>
                      Chốt kèo: <strong className="underline">{winner}</strong> trả bill nhé!
                    </>
                  ) : (
                    <>
                      Hôm nay ăn: <strong className="underline">{winner}</strong>!
                    </>
                  )}
                </span>
              </div>
            ) : (
              <p className="pt-2 text-xs text-[var(--text-muted)]">
                {isSpinning
                  ? isPayerMode
                    ? "Đang tìm đại gia thanh toán hóa đơn..."
                    : "Đang chọn món ngon cho bạn..."
                  : "Bấm nút Quay ở giữa hoặc nút bên phải để bắt đầu"}
              </p>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: Quản lý danh sách món / người trả */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-5 lg:col-span-6">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {isPayerMode
                  ? `Danh sách người tham gia (${items.length})`
                  : `Danh sách món ăn (${items.length})`}
              </span>
              <button
                type="button"
                onClick={handleResetDefaults}
                disabled={isSpinning}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--primary)] disabled:opacity-40"
              >
                <RefreshCw size={12} />
                <span>Mặc định</span>
              </button>
            </div>

            <form onSubmit={handleAddItem} className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isSpinning}
                placeholder={
                  isPayerMode
                    ? "Thêm tên người (VD: An, Khang...)"
                    : "Thêm món (VD: Bún bò, Sushi...)"
                }
                className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--text)] outline-none transition focus:border-[var(--primary)] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSpinning || !inputValue.trim()}
                className="inline-flex items-center gap-1.5 rounded-2xl [background:var(--button-primary)] px-4 py-2.5 text-sm font-bold text-[var(--button-primary-text)] transition hover:opacity-95 disabled:opacity-50"
              >
                <Plus size={16} />
                <span>Thêm</span>
              </button>
            </form>

            {/* Thẻ danh sách */}
            <div className="mt-4 flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <span
                  key={`${mode}-${item}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: SLICE_COLORS[idx % SLICE_COLORS.length],
                    }}
                  />
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    disabled={isSpinning || items.length <= 2}
                    title={
                      items.length <= 2
                        ? "Cần ít nhất 2 lựa chọn để quay"
                        : "Xóa mục này"
                    }
                    className="ml-0.5 text-[var(--text-muted)] transition hover:text-[var(--danger)] disabled:opacity-30"
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            {/* Chấm chỉ báo vị trí slide */}
            <div className="flex items-center gap-1.5">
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
              className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-6 py-2.5 text-sm font-bold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-95 disabled:opacity-50"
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