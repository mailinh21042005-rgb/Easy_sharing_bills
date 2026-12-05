"use client";

import { useState } from "react";
import { Camera, Receipt, ScanLine, Upload, X } from "pulsoicon-react";

interface BillUploadCardProps {
  step: "idle" | "preview" | "scanning" | "result";
  imagePreview: string | null;
  onFileSelect: (file?: File | null) => void;
  onPickFile: () => void;
  onCaptureCamera: () => void;
  onScan: () => void;
  onReset: () => void;
}

export default function BillUploadCard({
  step,
  imagePreview,
  onFileSelect,
  onPickFile,
  onCaptureCamera,
  onScan,
  onReset,
}: BillUploadCardProps) {
  const [dragOver, setDragOver] = useState(false);
  const isScanning = step === "scanning";

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (isScanning) return;
    onFileSelect(e.dataTransfer.files?.[0]);
  };

  return (
    <section className="hud-card flex flex-col justify-between rounded-3xl p-6 sm:p-7 lg:col-span-7">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Ảnh hóa đơn
          </span>
          <p className="mt-1 text-sm text-[var(--text-soft)]">
            {step === "idle" && "Tải ảnh hóa đơn từ máy tính hoặc chụp trực tiếp bằng điện thoại"}
            {step === "preview" && "Kiểm tra độ rõ nét trước khi bấm quét tự động"}
            {step === "scanning" && "AI đang đọc tên món, đơn giá và tổng thanh toán..."}
            {step === "result" && "Đã trích xuất xong — chỉnh người tham gia ở bảng bên dưới"}
          </p>
        </div>

        {step !== "idle" && (
          <button
            type="button"
            disabled={isScanning}
            onClick={onReset}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[var(--border)] disabled:hover:text-[var(--text-muted)]"
          >
            <X size={14} />
            <span>Đổi ảnh</span>
          </button>
        )}
      </div>

      {/* Vùng kéo thả khi chưa chọn ảnh */}
      {step === "idle" && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`flex min-h-[250px] cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
            dragOver
              ? "border-[var(--primary)] bg-[var(--primary-soft)]"
              : "border-[var(--border)] bg-[var(--surface-soft)] hover:border-[var(--border-strong)]"
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Receipt size={28} />
          </div>
          <div>
            <p className="text-base font-bold text-[var(--text)]">
              Kéo &amp; thả hóa đơn vào đây
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Hỗ trợ JPG, PNG, WEBP, HEIC (tối đa 15 MB)
            </p>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onPickFile();
              }}
              className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-5 py-2.5 text-xs font-bold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-95"
            >
              <Upload size={15} />
              <span>Chọn ảnh từ thiết bị</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onCaptureCamera();
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)]"
            >
              <Camera size={15} />
              <span>Chụp ảnh bill</span>
            </button>
          </div>
        </label>
      )}

      {/* Khung xem trước ảnh đã chọn */}
      {step !== "idle" && imagePreview && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePreview}
              alt="Ảnh hóa đơn"
              className="max-h-72 rounded-xl object-contain shadow-sm"
            />
          </div>

          {step === "preview" && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onScan}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl [background:var(--button-primary)] px-5 py-3.5 text-sm font-bold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-95"
              >
                <ScanLine size={18} />
                <span>Bắt đầu quét &amp; chia tiền</span>
              </button>
              <button
                type="button"
                onClick={onPickFile}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)]"
              >
                Chọn ảnh khác
              </button>
            </div>
          )}

          {step === "scanning" && (
            <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3.5">
              <div className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-[var(--primary-soft)] border-t-[var(--primary)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--primary)]">
                  Đang nhận diện nội dung hóa đơn...
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Quá trình mất khoảng 2–5 giây, các thao tác chọn/đổi ảnh tạm khóa.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}