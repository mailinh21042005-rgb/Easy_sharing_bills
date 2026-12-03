"use client";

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
  return (
    <section className="hud-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-5">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Thao tác nhanh
        </span>
        <p className="mt-1 text-sm text-[var(--text-soft)]">
          Chọn nguồn ảnh hoặc quét lại hóa đơn mới
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPickFile}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-left transition hover:border-[var(--border-strong)]"
          >
            <span className="text-xl">🖼️</span>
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
              <span className="text-xl">🔄</span>
              <div className="mt-3">
                <p className="text-sm font-semibold text-[var(--text)]">Quét bill mới</p>
                <p className="text-[11px] text-[var(--text-muted)]">Tạo phiên chia mới</p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCaptureCamera}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4 text-left transition hover:border-[var(--border-strong)]"
            >
              <span className="text-xl">📸</span>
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
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          💡 Mẹo quét chính xác
        </p>
        <ul className="space-y-2 text-xs text-[var(--text-muted)]">
          {TIPS.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-bold text-[var(--primary)]">✓</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}