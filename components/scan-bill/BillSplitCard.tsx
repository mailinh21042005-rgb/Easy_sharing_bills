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
  RefreshCw,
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
  GroupOption,
  Participant,
  SplitCalculationResult,
  formatDueDateVN,
  formatVND,
  getLocalDateInputValue,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

const DUE_DATE_PRESETS = [
  { label: "Hôm nay", offset: 0 },
  { label: "+1 ngày", offset: 1 },
  { label: "+3 ngày", offset: 3 },
  { label: "+7 ngày", offset: 7 },
];

function EditIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}

function CalendarIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function ChevronDownIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

interface BillSplitCardProps {
  items: BillItem[];
  baseBillTotal: number;
  finalTotal: number;
  extraDiscount: ExtraDiscount;
  extraDiscountAmount: number;
  dueDate: string;
  participants: Participant[];
  assignments: BillAssignments;
  splitResult: SplitCalculationResult;
  groups: GroupOption[];
  selectedGroupId: number | null;
  isLoadingGroups: boolean;
  isLoadingGroupMembers: boolean;
  groupError: string;
  onSelectGroup: (groupId: number | null) => void;
  onReloadGroupMembers: () => void;
  onChangeDueDate: (date: string) => void;
  onChangeExtraDiscount: (discount: ExtraDiscount) => void;
  onAddParticipant: (name: string) => void;
  onUpdateParticipant: (memberId: string, name: string) => void;
  onRemoveParticipant: (memberId: string) => void;
  onToggleCheck: (itemId: string, memberId: string) => void;
  onUpdatePortion: (itemId: string, memberId: string, portion: number) => void;
  onToggleAllRow: (itemId: string) => void;
  onAddItem: (item: Omit<BillItem, "id">) => void;
  onUpdateItem: (
    itemId: string,
    updated: { name: string; quantity: number; unitPrice: number }
  ) => void;
  onDeleteItem: (itemId: string) => void;
}

export default function BillSplitCard({
  items,
  baseBillTotal,
  finalTotal,
  extraDiscount,
  extraDiscountAmount,
  dueDate,
  participants,
  assignments,
  splitResult,
  groups,
  selectedGroupId,
  isLoadingGroups,
  isLoadingGroupMembers,
  groupError,
  onSelectGroup,
  onReloadGroupMembers,
  onChangeDueDate,
  onChangeExtraDiscount,
  onAddParticipant,
  onUpdateParticipant,
  onRemoveParticipant,
  onToggleCheck,
  onUpdatePortion,
  onToggleAllRow,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}: BillSplitCardProps) {
  const { data: session } = authClient.useSession();
  const isLoggedIn = Boolean(session?.user);

  const [memberInput, setMemberInput] = useState("");
  const [copied, setCopied] = useState(false);

  // State chọn nhóm
  const [showGroupMenu, setShowGroupMenu] = useState(false);
  const groupMenuRef = useRef<HTMLDivElement>(null);

  // State sửa tên thành viên inline
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(
    null
  );
  const [editingParticipantName, setEditingParticipantName] = useState("");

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

  // State cho modal sửa sản phẩm
  const [editItemTarget, setEditItemTarget] = useState<BillItem | null>(null);
  const [editItemName, setEditItemName] = useState("");
  const [editItemQty, setEditItemQty] = useState("1");
  const [editItemPrice, setEditItemPrice] = useState("");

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

  // Đóng dropdown chọn nhóm khi bấm ra ngoài hoặc nhấn Esc
  useEffect(() => {
    if (!showGroupMenu) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        groupMenuRef.current &&
        !groupMenuRef.current.contains(e.target as Node)
      ) {
        setShowGroupMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowGroupMenu(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showGroupMenu]);

  // Đóng modal sửa món khi nhấn Esc
  useEffect(() => {
    if (!editItemTarget) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditItemTarget(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [editItemTarget]);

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

  const selectedGroup =
    selectedGroupId !== null
      ? groups.find((g) => g.id === selectedGroupId) ?? null
      : null;

  const linkedAccountCount = participants.filter((p) =>
    Boolean(p.userId)
  ).length;

  const todayDateStr = getLocalDateInputValue(0);
  const isDueDateInPast = Boolean(dueDate && dueDate < todayDateStr);

  const currentBillKey = JSON.stringify({
    selectedGroupId,
    dueDate,
    finalTotal,
    extraDiscount,
    items: items.map((i) => ({
      id: i.id,
      name: i.name,
      quantity: i.quantity,
      totalPrice: i.totalPrice,
    })),
    participants: participants.map((p) => ({
      id: p.id,
      userId: p.userId ?? null,
      name: p.name,
    })),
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

  const startEditParticipant = (person: Participant) => {
    setEditingParticipantId(person.id);
    setEditingParticipantName(person.name);
  };

  const commitEditParticipant = () => {
    if (!editingParticipantId) return;
    const trimmed = editingParticipantName.trim();
    if (trimmed) {
      onUpdateParticipant(editingParticipantId, trimmed);
    }
    setEditingParticipantId(null);
    setEditingParticipantName("");
  };

  const cancelEditParticipant = () => {
    setEditingParticipantId(null);
    setEditingParticipantName("");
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

  const openEditItemModal = (item: BillItem) => {
    setEditItemTarget(item);
    setEditItemName(item.name);
    setEditItemQty(String(item.quantity));
    setEditItemPrice(String(item.unitPrice));
  };

  const handleSubmitEditItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItemTarget) return;
    const trimmedName = editItemName.trim();
    const quantity = Math.max(1, parseInt(editItemQty, 10) || 1);
    const unitPrice = Number(editItemPrice.replace(/\D/g, "")) || 0;

    if (!trimmedName || unitPrice <= 0) return;

    onUpdateItem(editItemTarget.id, {
      name: trimmedName,
      quantity,
      unitPrice,
    });
    setEditItemTarget(null);
  };

  const editPreviewTotal =
    Math.max(1, parseInt(editItemQty, 10) || 1) *
    (Number(editItemPrice.replace(/\D/g, "")) || 0);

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
    const headerLines = [
      selectedGroup
        ? `🧾 KẾT QUẢ CHIA TIỀN NHÓM: ${selectedGroup.name}`
        : `🧾 KẾT QUẢ CHIA TIỀN HÓA ĐƠN`,
    ];

    if (extraDiscountAmount > 0) {
      headerLines.push(`• Tổng trên hóa đơn: ${formatVND(baseBillTotal)}`);
      headerLines.push(
        `• Giảm giá ngoài lề: -${formatVND(extraDiscountAmount)}`
      );
    }
    headerLines.push(`• Tổng thanh toán: ${formatVND(finalTotal)}`);
    if (dueDate) {
      headerLines.push(`• Hạn chuyển tiền: ${formatDueDateVN(dueDate)}`);
    }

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

    if (isDueDateInPast) {
      setSaveError("Ngày không hợp lệ, hãy chọn ngày sắp tới.");
      return;
    }

    if (splitResult.unassignedCount > 0) {
      const confirmed = window.confirm(
        `Vẫn còn ${splitResult.unassignedCount} món chưa chia (${formatVND(
          splitResult.unassignedAmount
        )}). Bạn vẫn muốn lưu hóa đơn ngay bây giờ?`
      );
      if (!confirmed) return;
    }

    setIsSaving(true);
    setSaveError("");
    setSavedNotice("");

    const firstItemName = items[0]?.name || "Hóa đơn chia tiền";
    const title =
      items.length > 1
        ? `${firstItemName} (+${items.length - 1} món)`
        : firstItemName;

    try {
      const res = await fetch(`${API_BASE}/api/bills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          itemsSum: splitResult.itemsSum,
          grandTotal: finalTotal,
          groupId: selectedGroupId,
          dueDate: dueDate || null,
          items,
          participants: splitResult.summaryList.map((p) => ({
            id: p.id,
            userId: p.userId ?? null,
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
      window.dispatchEvent(new Event("refreshNavbarNotif"));
      const dueSuffix = dueDate ? `, hạn trả ${formatDueDateVN(dueDate)}` : "";
      if (selectedGroupId !== null) {
        setSavedNotice(
          `Đã lưu hóa đơn nhóm "${selectedGroup?.name ?? `#${selectedGroupId}`}" (${formatVND(
            data.grandTotal
          )}) — ghi nhận công nợ cho ${data.linkedUsersCount ?? linkedAccountCount} tài khoản và gửi thông báo cho ${data.notifiedUsersCount ?? 0} thành viên${dueSuffix}.`
        );
      } else {
        setSavedNotice(
          `Đã lưu hóa đơn (${formatVND(data.amount)}) vào database và biểu đồ trang chủ${dueSuffix}.`
        );
      }
      setTimeout(() => setSavedNotice(""), 5000);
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
        /* Bố cục 2 cột: Trái chọn món & khẩu phần (7 cột) — Phải hạn trả, giảm giá ngoài lề & kết quả (5 cột) */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* CỘT TRÁI: Chọn nhóm + CRUD thành viên + Bảng checkbox & CRUD món */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
            {/* 1. Người tham gia & Nút Chọn nhóm */}
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
                  1. Người tham gia chia bill
                </label>

                {isLoggedIn && (
                  <div ref={groupMenuRef} className="relative flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowGroupMenu((prev) => !prev)}
                      disabled={isLoadingGroupMembers}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition disabled:opacity-60 ${
                        selectedGroupId !== null
                          ? "border-(--primary) bg-(--primary-soft) text-(--primary)"
                          : "border-(--border) bg-(--surface-soft) text-(--text) hover:border-(--border-strong)"
                      }`}
                    >
                      <Users size={14} />
                      <span className="max-w-44 truncate">
                        {isLoadingGroupMembers
                          ? "Đang tải thành viên..."
                          : selectedGroupId !== null
                            ? `Nhóm: ${selectedGroup?.name ?? `#${selectedGroupId}`}`
                            : "Chọn nhóm"}
                      </span>
                      <ChevronDownIcon className="h-3.5 w-3.5 shrink-0" />
                    </button>

                    {selectedGroupId !== null && (
                      <>
                        <button
                          type="button"
                          onClick={onReloadGroupMembers}
                          disabled={isLoadingGroupMembers}
                          title="Tải lại toàn bộ thành viên nhóm"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-(--border) bg-(--surface-soft) text-(--text-muted) transition hover:border-(--border-strong) hover:text-(--primary) disabled:opacity-50"
                        >
                          <RefreshCw size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectGroup(null)}
                          title="Bỏ chọn nhóm (chuyển về chia lẻ)"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-(--border) bg-(--surface-soft) text-(--text-muted) transition hover:border-(--danger) hover:text-(--danger)"
                        >
                          <X size={13} />
                        </button>
                      </>
                    )}

                    {/* Dropdown danh sách nhóm */}
                    {showGroupMenu && (
                      <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-(--border) bg-(--surface) p-2 shadow-xl">
                        <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-(--text-muted)">
                          Lấy thành viên từ nhóm
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectGroup(null);
                            setShowGroupMenu(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
                            selectedGroupId === null
                              ? "bg-(--primary-soft) text-(--primary)"
                              : "text-(--text-muted) hover:bg-(--surface-soft) hover:text-(--text)"
                          }`}
                        >
                          <span>Chia lẻ (không gắn nhóm)</span>
                          {selectedGroupId === null && <Check size={14} />}
                        </button>

                        <div className="my-1.5 border-t border-(--border)" />

                        {isLoadingGroups ? (
                          <p className="px-2.5 py-3 text-center text-xs text-(--text-muted)">
                            Đang tải danh sách nhóm...
                          </p>
                        ) : groups.length === 0 ? (
                          <div className="px-2.5 py-3 text-center text-xs text-(--text-muted)">
                            <p>Bạn chưa tham gia nhóm nào.</p>
                            <Link
                              href="/groups"
                              onClick={() => setShowGroupMenu(false)}
                              className="mt-1 inline-block font-semibold text-(--primary) underline"
                            >
                              Đi tới trang Nhóm
                            </Link>
                          </div>
                        ) : (
                          <div className="max-h-56 space-y-0.5 overflow-y-auto">
                            {groups.map((group) => {
                              const isSelected = selectedGroupId === group.id;
                              return (
                                <button
                                  key={group.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectGroup(group.id);
                                    setShowGroupMenu(false);
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                                    isSelected
                                      ? "bg-(--primary-soft) font-bold text-(--primary)"
                                      : "font-medium text-(--text) hover:bg-(--surface-soft)"
                                  }`}
                                >
                                  <span className="min-w-0 truncate">
                                    {group.name}
                                  </span>
                                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-(--text-muted)">
                                    <span>{group.memberCount} TV</span>
                                    {isSelected && (
                                      <Check
                                        size={14}
                                        className="text-(--primary)"
                                      />
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {selectedGroupId !== null && (
                <p className="mb-2.5 text-[11px] text-(--text-muted)">
                  Đang đồng bộ nhóm{" "}
                  <span className="font-semibold text-(--text)">
                    {selectedGroup?.name ?? `#${selectedGroupId}`}
                  </span>{" "}
                  ·{" "}
                  <span className="font-semibold text-(--success)">
                    {linkedAccountCount} tài khoản
                  </span>{" "}
                  sẽ tự động nhận công nợ sau khi lưu.
                </p>
              )}

              {groupError && (
                <p
                  role="alert"
                  className="mb-2.5 rounded-xl border border-(--danger) bg-(--danger-soft) px-3 py-2 text-xs font-medium text-(--danger)"
                >
                  {groupError}
                </p>
              )}

              <form
                onSubmit={handleSubmitMember}
                className="flex w-full min-w-0 items-center gap-2"
              >
                <input
                  type="text"
                  value={memberInput}
                  onChange={(e) => setMemberInput(e.target.value)}
                  placeholder="Thêm người ngoài nhóm (VD: Linh, Nhi, Minh...)"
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
                  {participants.map((person) => {
                    const isEditing = editingParticipantId === person.id;
                    const isLinked = Boolean(person.userId);

                    if (isEditing) {
                      return (
                        <div
                          key={person.id}
                          className="inline-flex items-center gap-1 rounded-full border border-(--primary) bg-(--surface) px-2 py-0.5"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editingParticipantName}
                            onChange={(e) =>
                              setEditingParticipantName(e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                commitEditParticipant();
                              } else if (e.key === "Escape") {
                                cancelEditParticipant();
                              }
                            }}
                            aria-label="Sửa tên thành viên"
                            className="w-28 bg-transparent px-1.5 py-0.5 text-xs font-semibold text-(--text) outline-none"
                          />
                          <button
                            type="button"
                            onClick={commitEditParticipant}
                            title="Lưu tên mới"
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-(--primary-soft) text-(--primary)"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditParticipant}
                            title="Hủy sửa"
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-(--text-muted) hover:text-(--danger)"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <span
                        key={person.id}
                        title={
                          isLinked
                            ? "Liên kết tài khoản — sẽ lưu công nợ vào database cá nhân"
                            : "Người thêm thủ công (chưa liên kết tài khoản)"
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-(--border) bg-(--primary-soft) px-3 py-1 text-xs font-semibold text-(--primary)"
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isLinked ? "bg-(--success)" : "bg-(--text-soft)"
                          }`}
                        />
                        <span>{person.name}</span>
                        <button
                          type="button"
                          onClick={() => startEditParticipant(person)}
                          className="inline-flex items-center text-(--text-muted) transition hover:text-(--primary)"
                          title="Đổi tên hiển thị"
                        >
                          <EditIcon className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveParticipant(person.id)}
                          className="inline-flex items-center text-(--text-muted) transition hover:text-(--danger)"
                          title="Xóa người này"
                        >
                          <X size={13} />
                        </button>
                      </span>
                    );
                  })}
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
                    className="overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden"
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

                                <div className="mt-0.5 flex shrink-0 items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditItemModal(item)}
                                    className="inline-flex items-center justify-center rounded-lg p-1 text-(--text-soft) transition hover:bg-(--primary-soft) hover:text-(--primary)"
                                    title="Sửa món này"
                                  >
                                    <EditIcon className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteItem(item.id)}
                                    className="inline-flex items-center justify-center rounded-lg p-1 text-(--text-soft) transition hover:bg-(--danger-soft) hover:text-(--danger)"
                                    title="Xóa món này khỏi bill"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-(--primary)">
                                  {formatVND(item.totalPrice)}
                                </span>
                                {item.originalPrice && (
                                  <span className="text-[11px] text-(--text-soft) line-through">
                                    {formatVND(
                                      item.originalPrice * item.quantity
                                    )}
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
                                    Đã chia {totalAssignedPortions}/
                                    {item.quantity} phần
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
                                            const val = parseFloat(
                                              e.target.value
                                            );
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
                  Chọn một nhóm hoặc nhập tên ít nhất 1 người ở phía trên để hiện bảng tick món.
                </p>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: Hạn chuyển tiền + Giảm giá ngoài lề + Tổng kết từng người */}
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
                      disabled={finalTotal <= 0 || isSaving || hasSaved || isDueDateInPast}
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
                            : selectedGroupId !== null
                              ? "Lưu cho nhóm"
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

              {/* Khung chọn hạn chuyển tiền (due_date) */}
              <div className="mb-4 rounded-2xl border border-(--border) bg-(--surface) p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="bill-due-date"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-(--text)"
                  >
                    <CalendarIcon className="h-3.5 w-3.5 text-(--primary)" />
                    <span>Hạn chuyển tiền (Due date)</span>
                  </label>
                  {dueDate ? (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeDueDate("");
                        if (saveError) setSaveError("");
                      }}
                      className="text-[11px] font-medium text-(--text-muted) hover:text-(--danger)"
                    >
                      Xóa hạn
                    </button>
                  ) : (
                    <span className="text-[11px] text-(--text-soft)">
                      Không bắt buộc
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    id="bill-due-date"
                    type="date"
                    min={todayDateStr}
                    value={dueDate}
                    aria-invalid={isDueDateInPast}
                    aria-describedby={dueDate ? "bill-due-date-hint" : undefined}
                    onChange={(e) => {
                      onChangeDueDate(e.target.value);
                      if (saveError) setSaveError("");
                    }}
                    className={`relative w-full min-w-0 rounded-xl border bg-(--surface-soft) py-2 pl-3 pr-10 text-sm font-semibold text-(--text) outline-none transition [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:top-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 ${
                      isDueDateInPast
                        ? "border-(--danger) focus:border-(--danger)"
                        : "border-(--border) focus:border-(--primary)"
                    }`}
                  />
                  <CalendarIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--text-muted)" />
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {DUE_DATE_PRESETS.map((preset) => {
                    const presetValue = getLocalDateInputValue(preset.offset);
                    const isActive = dueDate === presetValue;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          onChangeDueDate(presetValue);
                          if (saveError) setSaveError("");
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          isActive
                            ? "border-(--primary) bg-(--primary-soft) text-(--primary)"
                            : "border-(--border) bg-(--surface-soft) text-(--text-muted) hover:border-(--border-strong) hover:text-(--text)"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {dueDate &&
                  (isDueDateInPast ? (
                    <div
                      id="bill-due-date-hint"
                      role="alert"
                      className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-(--danger)"
                    >
                      <span>
                        Không thể đặt hạn trong quá khứ (tối thiểu{" "}
                        {formatDueDateVN(todayDateStr)}).
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeDueDate(todayDateStr);
                          if (saveError) setSaveError("");
                        }}
                        className="font-semibold underline hover:opacity-85"
                      >
                        Đặt về hôm nay
                      </button>
                    </div>
                  ) : (
                    <p
                      id="bill-due-date-hint"
                      className="mt-2 text-[11px] font-medium text-(--text-muted)"
                    >
                      Hạn chuyển khoản: {formatDueDateVN(dueDate)}
                    </p>
                  ))}
              </div>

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
                    Bill có giảm giá/phụ phí ({formatVND(splitResult.itemsSum)}{" "}
                    → {formatVND(finalTotal)}), tiền từng người đã tự động điều chỉnh theo tỷ lệ.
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
                            <p className="flex items-center gap-1.5 truncate text-sm font-bold text-(--text)">
                              <span className="truncate">{person.name}</span>
                              {person.userId && (
                                <span
                                  title="Sẽ lưu vào database tài khoản cá nhân"
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-(--success)"
                                />
                              )}
                            </p>
                            <p className="truncate text-xs text-(--text-muted)">
                              {person.details.length > 0
                                ? person.details
                                    .map((d) => {
                                      if (d.sharedWith <= 1) return d.name;
                                      const isEqualShare =
                                        Math.abs(
                                          d.portion * d.sharedWith -
                                            d.totalPortions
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

      {/* Modal sửa sản phẩm (Update trong CRUD) */}
      {editItemTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sửa món hàng"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSubmitEditItem}
            className="relative w-full max-w-md rounded-3xl border border-(--border) bg-(--background) p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setEditItemTarget(null)}
              aria-label="Đóng hộp thoại sửa món"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-(--surface-soft) text-(--text) transition hover:bg-(--border)"
            >
              <X size={16} />
            </button>

            <h3 className="text-lg font-bold text-(--text)">
              Sửa thông tin món hàng
            </h3>
            <p className="mt-1 text-xs text-(--text-muted)">
              Các ô tick chia phần của từng người vẫn được giữ nguyên sau khi lưu.
            </p>

            <div className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="edit-item-name"
                  className="mb-1.5 block text-xs font-semibold text-(--text)"
                >
                  Tên món hàng
                </label>
                <input
                  id="edit-item-name"
                  type="text"
                  required
                  value={editItemName}
                  onChange={(e) => setEditItemName(e.target.value)}
                  className="w-full rounded-xl border border-(--border) bg-(--surface-soft) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary)"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-item-qty"
                    className="mb-1.5 block text-xs font-semibold text-(--text)"
                  >
                    Số lượng
                  </label>
                  <input
                    id="edit-item-qty"
                    type="number"
                    min={1}
                    required
                    value={editItemQty}
                    onChange={(e) => setEditItemQty(e.target.value)}
                    className="w-full rounded-xl border border-(--border) bg-(--surface-soft) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary)"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-item-price"
                    className="mb-1.5 block text-xs font-semibold text-(--text)"
                  >
                    Đơn giá (VNĐ)
                  </label>
                  <input
                    id="edit-item-price"
                    type="text"
                    inputMode="numeric"
                    required
                    value={editItemPrice}
                    onChange={(e) => setEditItemPrice(e.target.value)}
                    className="w-full rounded-xl border border-(--border) bg-(--surface-soft) px-3.5 py-2.5 text-sm text-(--text) outline-none transition focus:border-(--primary)"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-(--border) bg-(--surface-soft) px-3.5 py-2.5 text-xs">
                <span className="text-(--text-muted)">Thành tiền mới</span>
                <span className="text-sm font-bold text-(--primary)">
                  {formatVND(editPreviewTotal)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditItemTarget(null)}
                className="rounded-xl border border-(--border) bg-(--surface) px-4 py-2 text-xs font-semibold text-(--text-muted) transition hover:text-(--text)"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl [background:var(--button-primary)] px-4 py-2 text-xs font-bold text-(--button-primary-text) transition hover:opacity-95"
              >
                <Check size={14} />
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}