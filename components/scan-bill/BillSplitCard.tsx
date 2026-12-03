"use client";

import { useState } from "react";
import {
  BillItem,
  Participant,
  SplitCalculationResult,
  formatVND,
} from "./types";

interface BillSplitCardProps {
  items: BillItem[];
  grandTotal: number;
  participants: Participant[];
  assignments: Record<string, string[]>;
  splitResult: SplitCalculationResult;
  onAddParticipant: (name: string) => void;
  onRemoveParticipant: (memberId: string) => void;
  onToggleCheck: (itemId: string, memberId: string) => void;
  onToggleAllRow: (itemId: string) => void;
}

export default function BillSplitCard({
  items,
  grandTotal,
  participants,
  assignments,
  splitResult,
  onAddParticipant,
  onRemoveParticipant,
  onToggleCheck,
  onToggleAllRow,
}: BillSplitCardProps) {
  const [memberInput, setMemberInput] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmitMember = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = memberInput.trim();
    if (!trimmed) return;
    onAddParticipant(trimmed);
    setMemberInput("");
  };

  const handleCopyResult = () => {
    const lines = [
      `🧾 KẾT QUẢ CHIA TIỀN HÓA ĐƠN (Tổng: ${formatVND(grandTotal)})`,
      `--------------------------------`,
      ...splitResult.summaryList.map(
        (p) => `• ${p.name}: ${formatVND(p.finalTotal)}`
      ),
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (items.length === 0) {
    return (
      <section className="hud-card rounded-3xl p-8 text-center lg:col-span-12">
        <span className="text-3xl">🔍</span>
        <h2 className="mt-2 text-base font-bold text-[var(--text)]">
          Không nhận diện được món hàng nào
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Hãy chụp lại hóa đơn rõ nét, đủ ánh sáng rồi thử quét lại.
        </p>
      </section>
    );
  }

  return (
    <section className="hud-card rounded-3xl p-6 sm:p-7 lg:col-span-12">
      {/* Header khối chia tiền */}
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            💸 Bảng Chia Tiền Hóa Đơn
          </span>
          <h2 className="mt-1 text-xl font-bold text-[var(--text)]">
            Chọn món từng người sử dụng ({items.length} món)
          </h2>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Tổng thanh toán
          </span>
          <span className="text-lg font-bold text-[var(--primary)]">
            {formatVND(grandTotal)}
          </span>
        </div>
      </div>

      {/* Bố cục 2 cột: Trái chọn món (7 cột) — Phải kết quả từng người (5 cột) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI: Nhập tên + Bảng checkbox */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* 1. Thêm người tham gia */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              1. Người tham gia chia bill
            </label>
            <form onSubmit={handleSubmitMember} className="flex gap-2">
              <input
                type="text"
                value={memberInput}
                onChange={(e) => setMemberInput(e.target.value)}
                placeholder="Nhập tên (VD: Linh, Nhi, Minh...)"
                className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-2.5 text-sm text-[var(--text)] outline-none transition focus:border-[var(--primary)]"
              />
              <button
                type="submit"
                className="rounded-2xl [background:var(--button-primary)] px-5 py-2.5 text-sm font-bold text-[var(--button-primary-text)] transition hover:opacity-95"
              >
                + Thêm
              </button>
            </form>

            {participants.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {participants.map((person) => (
                  <span
                    key={person.id}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--primary)]"
                  >
                    {person.name}
                    <button
                      type="button"
                      onClick={() => onRemoveParticipant(person.id)}
                      className="text-[var(--text-muted)] transition hover:text-[var(--danger)]"
                      title="Xóa người này"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 2. Ma trận chọn món */}
          {participants.length > 0 ? (
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  2. Tick chọn món theo từng người
                </span>
                {splitResult.unassignedCount > 0 && (
                  <span className="rounded-full bg-[var(--warning-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--warning)]">
                    ⚠️ Còn {splitResult.unassignedCount} món chưa chia (
                    {formatVND(splitResult.unassignedAmount)})
                  </span>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[var(--border)]">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)]">
                      <th className="sticky left-0 z-10 bg-[var(--surface-soft)] px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                        Món hàng
                      </th>
                      {participants.map((person) => (
                        <th
                          key={person.id}
                          className="min-w-[84px] px-3 py-3 text-center text-xs font-bold text-[var(--text)]"
                        >
                          {person.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const checkedList = assignments[item.id] || [];
                      const isAllChecked =
                        checkedList.length === participants.length &&
                        participants.length > 0;

                      return (
                        <tr
                          key={item.id}
                          className={`border-b border-[var(--border)] last:border-b-0 ${
                            idx % 2 === 0
                              ? "bg-[var(--surface)]"
                              : "bg-[var(--surface-soft)]"
                          }`}
                        >
                          <td className="sticky left-0 z-10 bg-inherit px-4 py-3">
                            <div className="font-semibold text-[var(--text)]">
                              {item.name}
                              {item.quantity > 1 && (
                                <span className="ml-1.5 rounded-md bg-[var(--primary-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                                  x{item.quantity}
                                </span>
                              )}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[var(--primary)]">
                                {formatVND(item.totalPrice)}
                              </span>
                              {item.originalPrice && (
                                <span className="text-[11px] text-[var(--text-soft)] line-through">
                                  {formatVND(item.originalPrice * item.quantity)}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => onToggleAllRow(item.id)}
                                className="text-[11px] font-medium text-[var(--text-muted)] underline hover:text-[var(--primary)]"
                              >
                                {isAllChecked ? "Bỏ chọn hết" : "Chia đều nhóm"}
                              </button>
                            </div>
                          </td>

                          {participants.map((person) => {
                            const isChecked = checkedList.includes(person.id);
                            return (
                              <td
                                key={person.id}
                                onClick={() => onToggleCheck(item.id, person.id)}
                                className="cursor-pointer px-3 py-3 text-center transition hover:bg-[var(--primary-soft)]"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {}}
                                  className="h-5 w-5 cursor-pointer accent-[var(--primary)]"
                                />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] py-10 text-center">
              <span className="text-2xl">👥</span>
              <p className="mt-2 text-sm font-semibold text-[var(--text)]">
                Chưa có người tham gia
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Nhập tên ít nhất 1 người ở ô phía trên để hiện bảng tick món.
              </p>
            </div>
          )}
        </div>

        {/* CỘT PHẢI: Tổng kết từng người (cập nhật trực tiếp) */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-5 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text)]">
                3. Kết quả từng người
              </h3>
              {participants.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="rounded-full [background:var(--button-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--button-primary-text)] transition hover:opacity-95"
                >
                  {copied ? "✅ Đã copy" : "📋 Copy kết quả"}
                </button>
              )}
            </div>

            {splitResult.hasDiscountOrFee && (
              <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--warning-soft)] px-3.5 py-2.5 text-xs text-[var(--warning)]">
                💡 Bill có giảm giá/phụ phí ({formatVND(splitResult.itemsSum)} →{" "}
                {formatVND(grandTotal)}), tiền từng người đã tự động điều chỉnh theo tỷ lệ.
              </div>
            )}

            {participants.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                Số tiền từng người cần trả sẽ hiển thị tự động tại đây.
              </p>
            ) : (
              <div className="space-y-3">
                {splitResult.summaryList.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--avatar-background)] text-sm font-bold text-[var(--avatar-text)]">
                        {person.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[var(--text)]">
                          {person.name}
                        </p>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {person.details.length > 0
                            ? person.details
                                .map((d) =>
                                  d.sharedWith > 1
                                    ? `${d.name} (1/${d.sharedWith})`
                                    : d.name
                                )
                                .join(", ")
                            : "Chưa chọn món nào"}
                        </p>
                      </div>
                    </div>

                    <p className="shrink-0 text-base font-bold text-[var(--primary)]">
                      {formatVND(person.finalTotal)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}