"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Copy,
  Lightbulb,
  Minus,
  Plus,
  Search,
  Users,
  Wallet,
  X,
} from "pulsoicon-react";
import { authClient } from "@/lib/auth-client";
import {
  BillAssignments,
  BillItem,
  DiscountType,
  ExtraDiscount,
  Participant,
  SplitCalculationResult,
  formatVND,
} from "./types";

interface BillSplitCardProps {
  items: BillItem[];
  baseBillTotal: number;
  finalTotal: number;
  extraDiscount: ExtraDiscount;
  extraDiscountAmount: number;
  participants: Participant[];
  assignments: BillAssignments;
  splitResult: SplitCalculationResult;
  onChangeExtraDiscount: (discount: ExtraDiscount) => void;
  onAddParticipant: (name: string) => void;
  onRemoveParticipant: (memberId: string) => void;
  onToggleCheck: (itemId: string, memberId: string) => void;
  onUpdatePortion: (itemId: string, memberId: string, portion: number) => void;
  onToggleAllRow: (itemId: string) => void;
  onAddItem: (item: Omit<BillItem, "id">) => void;
  onDeleteItem: (itemId: string) => void;
}

export default function BillSplitCard({
  items,
  baseBillTotal,
  finalTotal,
  extraDiscount,
  extraDiscountAmount,
  participants,
  assignments,
  splitResult,
  onChangeExtraDiscount,
  onAddParticipant,
  onRemoveParticipant,
  onToggleCheck,
  onUpdatePortion,
  onToggleAllRow,
  onAddItem,
  onDeleteItem,
}: BillSplitCardProps) {
  const { data: session } = authClient.useSession();
  const isLoggedIn = Boolean(session?.user);

  const [memberInput, setMemberInput] = useState("");
  const [copied, setCopied] = useState(false);

  // State cho nút lưu hóa đơn vào database & chống bấm lưu trùng
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [saveError, setSaveError] = useState("");
  const [lastSavedKey, setLastSavedKey] = useState<string | null>(null);

  // State cho form thêm sản phẩm mới vào bill
  const [showAddItemForm, setShowAddItemForm] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("1");
  const [newItemPrice, setNewItemPrice] = useState("");

  // Ghim hàng tiêu đề bảng sát dưới Navbar khi cuộn màn hình
  const [stickyTop, setStickyTop] = useState(0);
  const headerScrollRef = useRef<HTMLDivElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const isSyncingScrollRef = useRef(false);

  useEffect(() => {
    const updateStickyTop = () => {
      const nav = document.querySelector("header, nav");
      if (!nav) {
        setStickyTop(0);
        return;
      }
      const style = window.getComputedStyle(nav);
      if (style.position === "sticky" || style.position === "fixed") {
        const rect = nav.getBoundingClientRect();
        setStickyTop(Math.max(0, Math.round(rect.bottom)));
      } else {
        setStickyTop(0);
      }
    };

    updateStickyTop();
    window.addEventListener("resize", updateStickyTop);
    return () => window.removeEventListener("resize", updateStickyTop);
  }, []);

  const syncTableScroll = (source: "header" | "body") => {
    if (isSyncingScrollRef.current) return;
    isSyncingScrollRef.current = true;

    const headerEl = headerScrollRef.current;
    const bodyEl = bodyScrollRef.current;

    if (headerEl && bodyEl) {
      if (source === "body") {
        headerEl.scrollLeft = bodyEl.scrollLeft;
      } else {
        bodyEl.scrollLeft = headerEl.scrollLeft;
      }
    }

    requestAnimationFrame(() => {
      isSyncingScrollRef.current = false;
    });
  };

  const currentBillKey = JSON.stringify({
    finalTotal,
    extraDiscount,
    items: items.map((i) => ({ id: i.id, totalPrice: i.totalPrice })),
    participants: participants.map((p) => ({ id: p.id, name: p.name })),
    assignments,
  });
  const hasSaved = lastSavedKey === currentBillKey;

  const handleSubmitMember = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = memberInput.trim();
    if (!trimmed) return;
    onAddParticipant(trimmed);
    setMemberInput("");
  };

  const handleSubmitItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newItemName.trim();
    const quantity = Math.max(1, parseInt(newItemQty, 10) || 1);
    const unitPrice = Number(newItemPrice.replace(/\D/g, "")) || 0;

    if (!trimmedName || unitPrice <= 0) return;

    onAddItem({
      name: trimmedName,
      quantity,
      unitPrice,
      originalPrice: null,
      totalPrice: quantity * unitPrice,
    });

    setNewItemName("");
    setNewItemQty("1");
    setNewItemPrice("");
    setShowAddItemForm(false);
  };

  const handleDiscountTypeChange = (nextType: DiscountType) => {
    if (nextType === extraDiscount.type) return;
    onChangeExtraDiscount({ type: nextType, value: 0 });
  };

  const handleDiscountValueChange = (rawInput: string) => {
    if (extraDiscount.type === "percent") {
      const cleaned = rawInput.replace(/[^0-9.]/g, "");
      const parsed = parseFloat(cleaned);
      const clamped = Number.isNaN(parsed)
        ? 0
        : Math.min(100, Math.max(0, parsed));
      onChangeExtraDiscount({ type: "percent", value: clamped });
      return;
    }

    const digits = rawInput.replace(/\D/g, "");
    const amount = digits ? parseInt(digits, 10) : 0;
    onChangeExtraDiscount({ type: "amount", value: amount });
  };

  const getPersonExtraSaved = (rawTotal: number, personFinalTotal: number) => {
    if (extraDiscountAmount <= 0 || splitResult.itemsSum <= 0) return 0;
    const beforeExtra = Math.round(
      rawTotal * (baseBillTotal / splitResult.itemsSum)
    );
    return Math.max(0, beforeExtra - personFinalTotal);
  };

  const handleCopyResult = () => {
    const headerLines =
      extraDiscountAmount > 0
        ? [
            `🧾 KẾT QUẢ CHIA TIỀN HÓA ĐƠN`,
            `• Tổng trên hóa đơn: ${formatVND(baseBillTotal)}`,
            `• Giảm giá ngoài lề: -${formatVND(extraDiscountAmount)}`,
            `• Tổng thanh toán: ${formatVND(finalTotal)}`,
          ]
        : [`🧾 KẾT QUẢ CHIA TIỀN HÓA ĐƠN (Tổng: ${formatVND(finalTotal)})`];

    const lines = [
      ...headerLines,
      `--------------------------------`,
      ...splitResult.summaryList.map((p) => {
        const extraSaved = getPersonExtraSaved(p.rawTotal, p.finalTotal);
        return extraSaved > 0
          ? `• ${p.name}: ${formatVND(p.finalTotal)} (giảm thêm ${formatVND(extraSaved)})`
          : `• ${p.name}: ${formatVND(p.finalTotal)}`;
      }),
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToChart = async () => {
    if (finalTotal <= 0 || isSaving || hasSaved) return;

    setIsSaving(true);
    setSaveError("");
    setSavedNotice("");

    const firstItemName = items[0]?.name || "Hóa đơn chia tiền";
    const title =
      items.length > 1
        ? `${firstItemName} (+${items.length - 1} món)`
        : firstItemName;

    try {
      const res = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          itemsSum: splitResult.itemsSum,
          grandTotal: finalTotal,
          items,
          participants: splitResult.summaryList.map((p) => ({
            id: p.id,
            name: p.name,
            finalTotal: p.finalTotal,
          })),
          assignments,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể lưu hóa đơn.");
      }

      setLastSavedKey(currentBillKey);
      setSavedNotice(
        `Đã lưu hóa đơn (${formatVND(data.amount)}) vào database và biểu đồ trang chủ.`
      );
      setTimeout(() => setSavedNotice(""), 3500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Lỗi kết nối khi lưu hóa đơn."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const tableMinWidth = 150 + participants.length * 96;

  return (
    <section className="hud-card overflow-visible! rounded-3xl p-4 sm:p-7 lg:col-span-12">
      {/* Header khối chia tiền */}
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-(--border) pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-(--primary)">
            <Wallet size={15} />
            <span>Bảng Chia Tiền Hóa Đơn</span>
          </span>
          <h2 className="mt-1 text-xl font-bold text-(--text)">
            Chọn món &amp; khẩu phần từng người ({items.length} món)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddItemForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-(--border) bg-(--surface-soft) px-4 py-2.5 text-xs font-bold text-(--primary) transition hover:border-(--border-strong)"
          >
            <Plus size={15} />
            <span>{showAddItemForm ? "Đóng thêm món" : "Thêm món"}</span>
          </button>

          <div className="flex items-center gap-3 rounded-2xl border border-(--border) bg-(--surface-soft) px-4 py-2.5">
            <span className="text-xs font-medium text-(--text-muted)">
              Tổng thanh toán
            </span>
            <span className="text-lg font-bold text-(--primary)">
              {formatVND(finalTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Form thêm món mới */}
      {(showAddItemForm || items.length === 0) && (
        <form
          onSubmit={handleSubmitItem}
          className="mb-6 rounded-2xl border border-(--border-strong) bg-(--surface-soft) p-4"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-(--primary)">
            + Thêm sản phẩm vào hóa đơn
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Tên món hàng (VD: Trà đào cam sả)"
              className="w-full min-w-0 rounded-xl border border-(--border) bg-(--surface) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary) sm:col-span-6"
            />
            <input
              type="number"
              min={1}
              value={newItemQty}
              onChange={(e) => setNewItemQty(e.target.value)}
              placeholder="SL"
              title="Số lượng"
              className="w-full min-w-0 rounded-xl border border-(--border) bg-(--surface) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary) sm:col-span-2"
            />
            <input
              type="text"
              inputMode="numeric"
              required
              value={newItemPrice}
              onChange={(e) => setNewItemPrice(e.target.value)}
              placeholder="Đơn giá (VNĐ)"
              className="w-full min-w-0 rounded-xl border border-(--border) bg-(--surface) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary) sm:col-span-4"
            />
          </div>

          <div className="mt-3 flex items-center justify-end gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAddItemForm(false)}
                className="rounded-xl border border-(--border) bg-(--surface) px-4 py-2 text-xs font-semibold text-(--text-muted) transition hover:text-(--text)"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl [background:var(--button-primary)] px-4 py-2 text-xs font-bold text-(--button-primary-text) transition hover:opacity-95"
            >
              <Plus size={14} />
              <span>Lưu vào bill</span>
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--border) p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-(--icon-background) text-(--icon-color)">
            <Search size={24} />
          </div>
          <h3 className="mt-3 text-base font-bold text-(--text)">
            Chưa có món hàng nào trong hóa đơn
          </h3>
          <p className="mt-1 text-xs text-(--text-muted)">
            Bạn có thể nhập thủ công ở khung phía trên hoặc chụp lại hóa đơn rõ nét hơn.
          </p>
        </div>
      ) : (
        /* Bố cục 2 cột: Trái chọn món & khẩu phần (7 cột) — Phải giảm giá ngoài lề & kết quả (5 cột) */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* CỘT TRÁI: Nhập tên + Bảng checkbox & khẩu phần */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
            {/* 1. Thêm người tham gia */}
            <div className="min-w-0">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                1. Người tham gia chia bill
              </label>
              <form
                onSubmit={handleSubmitMember}
                className="flex w-full min-w-0 items-center gap-2"
              >
                <input
                  type="text"
                  value={memberInput}
                  onChange={(e) => setMemberInput(e.target.value)}
                  placeholder="Nhập tên (VD: Linh, Nhi, Minh...)"
                  className="min-w-0 flex-1 rounded-2xl border border-(--border) bg-(--surface-soft) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary) sm:px-4"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl [background:var(--button-primary)] px-4 py-2.5 text-sm font-bold text-(--button-primary-text) transition hover:opacity-95 sm:px-5"
                >
                  <Plus size={16} />
                  <span>Thêm</span>
                </button>
              </form>

              {participants.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {participants.map((person) => (
                    <span
                      key={person.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--primary-soft) px-3.5 py-1 text-xs font-semibold text-(--primary)"
                    >
                      <span>{person.name}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveParticipant(person.id)}
                        className="inline-flex items-center text-(--text-muted) transition hover:text-(--danger)"
                        title="Xóa người này"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Ma trận chọn món & điều chỉnh số phần */}
            {participants.length > 0 ? (
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                    2. Tick chọn &amp; chỉnh số phần từng người
                  </span>
                  {splitResult.unassignedCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-(--warning-soft) px-2.5 py-0.5 text-xs font-semibold text-(--warning)">
                      <AlertTriangle size={13} />
                      <span>
                        Còn {splitResult.unassignedCount} món chưa chia (
                        {formatVND(splitResult.unassignedAmount)})
                      </span>
                    </span>
                  )}
                </div>

                {/* Hàng tiêu đề ghim cứng trên màn hình khi cuộn xuống */}
                <div
                  style={{ top: stickyTop }}
                  className="sticky z-20 rounded-t-2xl border border-(--border) bg-(--surface-soft) shadow-xs"
                >
                  <div
                    ref={headerScrollRef}
                    onScroll={() => syncTableScroll("header")}
                    className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    <table
                      style={{ minWidth: `${tableMinWidth}px` }}
                      className="w-full table-fixed border-separate border-spacing-0 text-sm"
                    >
                      <colgroup>
                        <col />
                        {participants.map((person) => (
                          <col key={person.id} className="w-24 sm:w-27" />
                        ))}
                      </colgroup>
                      <thead>
                        <tr className="bg-(--surface-soft)">
                          <th className="sticky left-0 z-10 bg-(--surface-soft) px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-(--text-muted)">
                            Món hàng
                          </th>
                          {participants.map((person) => (
                            <th
                              key={person.id}
                              className="truncate px-2.5 py-3 text-center text-xs font-bold text-(--text)"
                              title={person.name}
                            >
                              {person.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                    </table>
                  </div>
                </div>

                {/* Danh sách món ăn cuộn theo trang và đồng bộ cuộn ngang với hàng tiêu đề */}
                <div
                  ref={bodyScrollRef}
                  onScroll={() => syncTableScroll("body")}
                  className="overflow-x-auto rounded-b-2xl border-x border-b border-(--border)"
                >
                  <table
                    style={{ minWidth: `${tableMinWidth}px` }}
                    className="w-full table-fixed border-separate border-spacing-0 text-sm"
                  >
                    <colgroup>
                      <col />
                      {participants.map((person) => (
                        <col key={person.id} className="w-24 sm:w-27" />
                      ))}
                    </colgroup>
                    <tbody>
                      {items.map((item, idx) => {
                        const itemPortions = assignments[item.id] || {};
                        const activeCount = participants.filter(
                          (p) => (itemPortions[p.id] || 0) > 0
                        ).length;
                        const totalAssignedPortions = participants.reduce(
                          (sum, p) => sum + (itemPortions[p.id] || 0),
                          0
                        );
                        const isAllChecked =
                          activeCount === participants.length &&
                          participants.length > 0;

                        return (
                          <tr
                            key={item.id}
                            className={`group ${
                              idx % 2 === 0
                                ? "bg-(--surface)"
                                : "bg-(--surface-soft)"
                            }`}
                          >
                            <td className="sticky left-0 z-10 border-b border-(--border) bg-inherit px-4 py-3 group-last:border-b-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-semibold text-(--text)">
                                  {item.name}
                                  {item.quantity > 1 && (
                                    <span className="ml-1.5 rounded-md bg-(--primary-soft) px-1.5 py-0.5 text-[11px] font-bold text-(--primary)">
                                      x{item.quantity}
                                    </span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onDeleteItem(item.id)}
                                  className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-lg p-1 text-(--text-soft) transition hover:bg-(--danger-soft) hover:text-(--danger)"
                                  title="Xóa món này khỏi bill"
                                >
                                  <X size={14} />
                                </button>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-(--primary)">
                                  {formatVND(item.totalPrice)}
                                </span>
                                {item.originalPrice && (
                                  <span className="text-[11px] text-(--text-soft) line-through">
                                    {formatVND(item.originalPrice * item.quantity)}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onToggleAllRow(item.id)}
                                  className="text-[11px] font-medium text-(--text-muted) underline hover:text-(--primary)"
                                >
                                  {isAllChecked ? "Bỏ chọn hết" : "Chia đều nhóm"}
                                </button>
                              </div>

                              {/* Trạng thái tổng khẩu phần đã chia cho món có số lượng > 1 */}
                              {item.quantity > 1 && totalAssignedPortions > 0 && (
                                <div className="mt-1.5">
                                  <span
                                    className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                      totalAssignedPortions === item.quantity
                                        ? "bg-(--success-soft) text-(--success)"
                                        : "bg-(--warning-soft) text-(--warning)"
                                    }`}
                                  >
                                    Đã chia {totalAssignedPortions}/{item.quantity} phần
                                  </span>
                                </div>
                              )}
                            </td>

                            {participants.map((person) => {
                              const portion = itemPortions[person.id] || 0;
                              const isChecked = portion > 0;

                              return (
                                <td
                                  key={person.id}
                                  className="border-b border-(--border) px-2.5 py-3 text-center align-middle transition hover:bg-(--primary-soft)/50 group-last:border-b-0"
                                >
                                  <div className="flex flex-col items-center justify-center gap-1.5">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() =>
                                        onToggleCheck(item.id, person.id)
                                      }
                                      aria-label={`Chọn ${item.name} cho ${person.name}`}
                                      className="h-5 w-5 cursor-pointer accent-(--primary)"
                                    />

                                    {isChecked && (
                                      <div className="inline-flex items-center rounded-lg border border-(--border) bg-(--surface) p-0.5 shadow-2xs">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdatePortion(
                                              item.id,
                                              person.id,
                                              portion > 1 ? portion - 1 : 0
                                            )
                                          }
                                          title="Giảm 1 phần"
                                          className="flex h-5 w-5 items-center justify-center rounded-md text-(--text-muted) transition hover:bg-(--surface-soft) hover:text-(--danger)"
                                        >
                                          <Minus size={11} />
                                        </button>

                                        <input
                                          type="number"
                                          min={0}
                                          step="0.5"
                                          value={portion}
                                          onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            onUpdatePortion(
                                              item.id,
                                              person.id,
                                              Number.isNaN(val) ? 0 : val
                                            );
                                          }}
                                          aria-label={`Số phần ${item.name} của ${person.name}`}
                                          className="w-8 bg-transparent text-center text-[11px] font-bold text-(--primary) outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                        />

                                        <button
                                          type="button"
                                          onClick={() =>
                                            onUpdatePortion(
                                              item.id,
                                              person.id,
                                              portion + 1
                                            )
                                          }
                                          title="Thêm 1 phần"
                                          className="flex h-5 w-5 items-center justify-center rounded-md text-(--text-muted) transition hover:bg-(--surface-soft) hover:text-(--primary)"
                                        >
                                          <Plus size={11} />
                                        </button>
                                      </div>
                                    )}
                                  </div>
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
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-(--border) py-10 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-(--icon-background) text-(--icon-color)">
                  <Users size={22} />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-(--text)">
                  Chưa có người tham gia
                </p>
                <p className="text-xs text-(--text-muted)">
                  Nhập tên ít nhất 1 người ở ô phía trên để hiện bảng tick món.
                </p>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: Giảm giá ngoài lề + Tổng kết từng người */}
          <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-(--border) bg-(--surface-soft) p-4 sm:p-5 lg:col-span-5">
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-(--text)">
                  3. Kết quả từng người
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {isLoggedIn ? (
                    <button
                      type="button"
                      onClick={handleSaveToChart}
                      disabled={finalTotal <= 0 || isSaving || hasSaved}
                      className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--surface) px-3.5 py-1.5 text-xs font-bold text-(--primary) transition hover:border-(--border-strong) disabled:opacity-50"
                    >
                      {hasSaved || savedNotice ? (
                        <Check size={14} />
                      ) : (
                        <Wallet size={14} />
                      )}
                      <span>
                        {isSaving
                          ? "Đang lưu..."
                          : hasSaved
                            ? "Đã lưu"
                            : "Lưu chi tiêu"}
                      </span>
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--surface) px-3.5 py-1.5 text-xs font-bold text-(--primary) transition hover:border-(--border-strong)"
                    >
                      <Wallet size={14} />
                      <span>Đăng nhập để lưu</span>
                    </Link>
                  )}

                  {participants.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyResult}
                      className="inline-flex items-center gap-1.5 rounded-full [background:var(--button-primary)] px-3.5 py-1.5 text-xs font-bold text-(--button-primary-text) transition hover:opacity-95"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copied ? "Đã copy" : "Copy kết quả"}</span>
                    </button>
                  )}
                </div>
              </div>

              {savedNotice && (
                <p className="mb-3 rounded-xl border border-(--border) bg-(--success-soft) px-3.5 py-2 text-xs font-medium text-(--success)">
                  {savedNotice}
                </p>
              )}

              {saveError && (
                <p
                  role="alert"
                  className="mb-3 rounded-xl border border-(--danger) bg-(--danger-soft) px-3.5 py-2 text-xs font-medium text-(--danger)"
                >
                  {saveError}
                </p>
              )}

              {/* Khung nhập giảm giá ngoài lề (không có trên bill) */}
              <div className="mb-4 rounded-2xl border border-(--border) bg-(--surface) p-3.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="extra-bill-discount"
                    className="text-xs font-semibold text-(--text)"
                  >
                    Giảm giá ngoài lề (không có trên bill)
                  </label>

                  <div className="inline-flex shrink-0 rounded-xl border border-(--border) bg-(--surface-soft) p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => handleDiscountTypeChange("amount")}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        extraDiscount.type === "amount"
                          ? "[background:var(--button-primary)] text-(--button-primary-text)"
                          : "text-(--text-muted) hover:text-(--text)"
                      }`}
                    >
                      VNĐ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDiscountTypeChange("percent")}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        extraDiscount.type === "percent"
                          ? "[background:var(--button-primary)] text-(--button-primary-text)"
                          : "text-(--text-muted) hover:text-(--text)"
                      }`}
                    >
                      %
                    </button>
                  </div>
                </div>

                <p className="mb-2.5 text-[11px] text-(--text-muted)">
                  Áp dụng voucher ví điện tử, ưu đãi thẻ hoặc khoản giảm thêm ngoài hóa đơn
                </p>

                <div className="relative flex items-center">
                  <input
                    id="extra-bill-discount"
                    type="text"
                    inputMode={
                      extraDiscount.type === "percent" ? "decimal" : "numeric"
                    }
                    value={
                      extraDiscount.value > 0 ? String(extraDiscount.value) : ""
                    }
                    onChange={(e) => handleDiscountValueChange(e.target.value)}
                    placeholder={
                      extraDiscount.type === "percent"
                        ? "Nhập % giảm thêm (VD: 10, 15...)"
                        : "Nhập số tiền giảm thêm (VD: 30000)"
                    }
                    className="w-full min-w-0 rounded-xl border border-(--border) bg-(--surface-soft) py-2 pl-3.5 pr-16 text-sm font-semibold text-(--text) outline-none transition focus:border-(--primary)"
                  />

                  <div className="absolute right-2.5 flex items-center gap-1.5">
                    {extraDiscount.value > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeExtraDiscount({
                            type: extraDiscount.type,
                            value: 0,
                          })
                        }
                        title="Xóa giảm giá ngoài lề"
                        className="rounded-md p-0.5 text-(--text-muted) transition hover:text-(--danger)"
                      >
                        <X size={14} />
                      </button>
                    )}
                    <span className="text-xs font-bold text-(--text-muted)">
                      {extraDiscount.type === "percent" ? "%" : "₫"}
                    </span>
                  </div>
                </div>

                {/* Tóm tắt tổng trên bill -> giảm giá ngoài lề -> tổng thanh toán */}
                <div className="mt-3 space-y-1 border-t border-(--border) pt-2.5 text-xs">
                  <div className="flex items-center justify-between text-(--text-muted)">
                    <span>Tổng trên hóa đơn</span>
                    <span className="font-semibold text-(--text)">
                      {formatVND(baseBillTotal)}
                    </span>
                  </div>

                  {extraDiscountAmount > 0 && (
                    <div className="flex items-center justify-between text-(--success)">
                      <span>
                        Giảm giá ngoài lề
                        {extraDiscount.type === "percent" &&
                        extraDiscount.value > 0
                          ? ` (${extraDiscount.value}%)`
                          : ""}
                      </span>
                      <span className="font-bold">
                        -{formatVND(extraDiscountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 text-sm font-bold text-(--text)">
                    <span>Tổng thanh toán</span>
                    <span className="text-(--primary)">
                      {formatVND(finalTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {splitResult.hasDiscountOrFee && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-(--border) bg-(--warning-soft) px-3.5 py-2.5 text-xs text-(--warning)">
                  <Lightbulb size={15} className="mt-0.5 shrink-0" />
                  <span>
                    Bill có giảm giá/phụ phí ({formatVND(splitResult.itemsSum)} →{" "}
                    {formatVND(finalTotal)}), tiền từng người đã tự động điều chỉnh theo tỷ lệ.
                  </span>
                </div>
              )}

              {participants.length === 0 ? (
                <p className="py-8 text-center text-xs text-(--text-muted)">
                  Số tiền từng người cần trả sẽ hiển thị tự động tại đây.
                </p>
              ) : (
                <div className="space-y-3">
                  {splitResult.summaryList.map((person) => {
                    const extraSaved = getPersonExtraSaved(
                      person.rawTotal,
                      person.finalTotal
                    );

                    return (
                      <div
                        key={person.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-(--border) bg-(--surface) p-3.5 transition hover:border-(--border-strong)"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--avatar-background) text-sm font-bold text-(--avatar-text)">
                            {person.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-(--text)">
                              {person.name}
                            </p>
                            <p className="truncate text-xs text-(--text-muted)">
                              {person.details.length > 0
                                ? person.details
                                    .map((d) => {
                                      if (d.sharedWith <= 1) return d.name;
                                      const isEqualShare =
                                        Math.abs(
                                          d.portion * d.sharedWith - d.totalPortions
                                        ) < 1e-6;
                                      return isEqualShare
                                        ? `${d.name} (1/${d.sharedWith})`
                                        : `${d.name} (${d.portion}/${d.totalPortions} phần)`;
                                    })
                                    .join(", ")
                                : "Chưa chọn món nào"}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-base font-bold text-(--primary)">
                            {formatVND(person.finalTotal)}
                          </p>
                          {extraSaved > 0 && (
                            <p className="text-[11px] font-semibold text-(--success)">
                              Giảm thêm -{formatVND(extraSaved)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}