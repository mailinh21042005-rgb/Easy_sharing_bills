"use client";

import {
  Camera,
  Check,
  Image as ImageIcon,
  Lightbulb,
  RefreshCw,
} from "pulsoicon-react";

interface ScanGuideCardProps {
  step: "idle" | "preview" | "scanning" | "result";
  onPickFile: () => void;
  onCaptureCamera: () => void;
  onReset: () => void;
}

const TIPS = [
  "Đặt hóa đơn trên mặt phẳng, đủ ánh sáng, không bóng đổ",
  "Chụp thẳng góc, chữ và cột giá tiền rõ nét",
  "Lấy trọn vẹn từ tên món đầu tiên đến dòng Tổng cộng",
];

export default function ScanGuideCard({
  step,
  onPickFile,
  onCaptureCamera,
  onReset,
}: ScanGuideCardProps) {
  const isScanning = step === "scanning";

  return (
    <section className="hud-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Thao tác nhanh
        </span>
        <p className="mt-1 text-sm text-[var(--text-soft)]">
          {isScanning
            ? "Đang quét hóa đơn, vui lòng chờ hoàn tất..."
            : "Chọn nguồn ảnh hoặc quét lại hóa đơn mới"}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isScanning}
            onClick={onPickFile}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-left transition hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[var(--border)]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
              <ImageIcon size={20} />
            </div>
            <div className="mt-3">
              <p className="text-sm font-semibold text-[var(--text)]">Thư viện ảnh</p>
              <p className="text-[11px] text-[var(--text-muted)]">Laptop &amp; điện thoại</p>
            </div>
          </button>

          {step === "result" ? (
            <button
              type="button"
              onClick={onReset}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-left transition hover:border-[var(--border-strong)]"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
                <RefreshCw size={20} />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-[var(--text)]">Quét bill mới</p>
                <p className="text-[11px] text-[var(--text-muted)]">Tạo phiên chia mới</p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              disabled={isScanning}
              onClick={onCaptureCamera}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-left transition hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[var(--border)]"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
                <Camera size={20} />
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold text-[var(--text)]">Mở camera</p>
                <p className="text-[11px] text-[var(--text-muted)]">Chụp bill trực tiếp</p>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Mẹo chụp gọn bên dưới */}
      <div className="mt-6 border-t border-[var(--border)] pt-4">
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <Lightbulb size={15} className="text-[var(--primary)]" />
          <span>Mẹo quét chính xác</span>
        </p>
        <ul className="space-y-2 text-xs text-[var(--text-muted)]">
          {TIPS.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[var(--primary)]" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}