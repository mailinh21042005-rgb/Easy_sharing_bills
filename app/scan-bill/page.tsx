"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Receipt } from "pulsoicon-react";
import RequireAuth from "@/components/RequireAuth";

interface BillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number | null;
  totalPrice: number;
}

interface ParsedBillData {
  items: BillItem[];
  grandTotal: number;
}

interface Participant {
  id: string;
  name: string;
}

interface SplitDetail {
  name: string;
  amount: number;
  sharedWith: number;
}

interface PersonSummary extends Participant {
  rawTotal: number;
  finalTotal: number;
  details: SplitDetail[];
}

/**
 * Nén và thu nhỏ kích thước ảnh chụp từ điện thoại/laptop (tối đa 1600px)
 * để tránh lỗi quá tải payload và tăng tốc độ nhận diện OCR.
 */
async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDimension = 1600;
      let { width, height } = img;

      if (width <= maxDimension && height <= maxDimension && file.size <= 1.5 * 1024 * 1024) {
        resolve(file);
        return;
      }

      if (width > height && width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else if (height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const compressedName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], compressedName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.85
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export default function ScanBillPage() {
  const [step, setStep] = useState<"idle" | "preview" | "scanning" | "result">("idle");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedBillData>({ items: [], grandTotal: 0 });
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // ── State cho tính năng Chia tiền ──
  const [showSplitPanel, setShowSplitPanel] = useState(false);
  const [memberInput, setMemberInput] = useState("");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [assignments, setAssignments] = useState<Record<string, string[]>>({});
  const [copied, setCopied] = useState(false);

  // Tự động lấy tên người dùng đang đăng nhập làm thành viên đầu tiên
  useEffect(() => {
    try {
      const userStr = localStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      if (user?.ten) {
        setParticipants([{ id: "member-1", name: String(user.ten) }]);
      }
    } catch {
      // Bỏ qua nếu dữ liệu localStorage không hợp lệ
    }
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const loadFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn tệp hình ảnh hợp lệ.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("Ảnh hóa đơn không được vượt quá 15 MB.");
      return;
    }

    setError("");
    setImagePreview(URL.createObjectURL(file));
    setSelectedFile(file);
    setParsedData({ items: [], grandTotal: 0 });
    setShowSplitPanel(false);
    setAssignments({});
    setStep("preview");
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    loadFile(e.dataTransfer.files?.[0]);
  };

  const processOCR = async () => {
    if (!selectedFile) return;
    setStep("scanning");
    setError("");

    try {
      const optimizedFile = await compressImageFile(selectedFile);
      const formData = new FormData();
      formData.append("billImage", optimizedFile);

      const response = await fetch("/api/scan-bill", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Không thể xử lý hóa đơn. Vui lòng thử lại.");
      }
      if (!result.data || !Array.isArray(result.data.items)) {
        throw new Error("Dữ liệu hóa đơn trả về không hợp lệ.");
      }

      setParsedData({
        items: result.data.items.map((item: Omit<BillItem, "id"> & { id?: string }, index: number) => ({
          ...item,
          id: item.id ?? `${item.name}-${index}`,
        })),
        grandTotal: Number(result.data.grandTotal) || 0,
      });
      setShowSplitPanel(false);
      setAssignments({});
      setStep("result");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối máy chủ. Vui lòng thử lại."
      );
      setStep("preview");
    }
  };

  const reset = () => {
    setStep("idle");
    setImagePreview(null);
    setSelectedFile(null);
    setParsedData({ items: [], grandTotal: 0 });
    setShowSplitPanel(false);
    setAssignments({});
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  // ── Thêm / Xóa người tham gia ──
  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    const name = memberInput.trim();
    if (!name) return;

    const newMember: Participant = {
      id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
    };
    setParticipants((prev) => [...prev, newMember]);
    setMemberInput("");
  };

  const handleRemoveParticipant = (memberId: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== memberId));
    setAssignments((prev) => {
      const updated: Record<string, string[]> = {};
      for (const itemId of Object.keys(prev)) {
        updated[itemId] = prev[itemId].filter((id) => id !== memberId);
      }
      return updated;
    });
  };

  // ── Tick / Bỏ tick checkbox món ăn cho từng người ──
  const toggleCheck = (itemId: string, memberId: string) => {
    setAssignments((prev) => {
      const current = prev[itemId] || [];
      const exists = current.includes(memberId);
      return {
        ...prev,
        [itemId]: exists
          ? current.filter((id) => id !== memberId)
          : [...current, memberId],
      };
    });
  };

  // Tick / Bỏ tick cả hàng (dùng chung cho tất cả mọi người)
  const toggleAllRow = (itemId: string) => {
    const allIds = participants.map((p) => p.id);
    setAssignments((prev) => {
      const current = prev[itemId] || [];
      const isFull = current.length === allIds.length && allIds.length > 0;
      return {
        ...prev,
        [itemId]: isFull ? [] : allIds,
      };
    });
  };

  // ── Tính toán số tiền từng người phải trả ──
  const splitResult = useMemo(() => {
    const itemsSum = parsedData.items.reduce(
      (sum, it) => sum + (Number(it.totalPrice) || 0),
      0
    );
    const hasDiscountOrFee =
      parsedData.grandTotal > 0 && itemsSum > 0 && parsedData.grandTotal !== itemsSum;
    const adjustmentRatio = hasDiscountOrFee ? parsedData.grandTotal / itemsSum : 1;

    const personMap: Record<string, PersonSummary> = {};
    participants.forEach((p) => {
      personMap[p.id] = {
        ...p,
        rawTotal: 0,
        finalTotal: 0,
        details: [],
      };
    });

    let unassignedCount = 0;
    let unassignedAmount = 0;

    parsedData.items.forEach((item) => {
      const price = Number(item.totalPrice) || 0;
      const checkedIds = (assignments[item.id] || []).filter((id) => personMap[id]);

      if (checkedIds.length === 0) {
        unassignedCount += 1;
        unassignedAmount += price;
        return;
      }

      const sharePerPerson = price / checkedIds.length;
      checkedIds.forEach((pid) => {
        personMap[pid].rawTotal += sharePerPerson;
        personMap[pid].details.push({
          name: item.name,
          amount: Math.round(sharePerPerson * adjustmentRatio),
          sharedWith: checkedIds.length,
        });
      });
    });

    const summaryList = participants.map((p) => {
      const entry = personMap[p.id];
      return {
        ...entry,
        finalTotal: Math.round(entry.rawTotal * adjustmentRatio),
      };
    });

    return {
      summaryList,
      unassignedCount,
      unassignedAmount,
      hasDiscountOrFee,
      itemsSum,
    };
  }, [parsedData, participants, assignments]);

  const handleCopyResult = () => {
    const lines = [
      `🧾 KẾT QUẢ CHIA TIỀN HÓA ĐƠN (Tổng: ${parsedData.grandTotal.toLocaleString("vi-VN")}đ)`,
      `--------------------------------`,
      ...splitResult.summaryList.map(
        (p) => `• ${p.name}: ${p.finalTotal.toLocaleString("vi-VN")}đ`
      ),
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <RequireAuth message="Vui lòng đăng nhập để sử dụng tính năng quét bill.">
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
        {/* ── Page Header ── */}
        <div className="mb-8 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Receipt size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] md:text-3xl">
              Scan &amp; Chia Tiền Tự Động
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Chụp trực tiếp hoặc tải ảnh hóa đơn từ điện thoại / laptop để bóc tách và chia tiền.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        {/* Input ẩn dùng chung cho chọn tệp (Laptop & ĐT) và chụp trực tiếp (ĐT) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* ══ LEFT: Upload / Preview / Result ══ */}
          <div className="flex flex-col gap-6">
            {/* Drop Zone — chỉ hiện khi chưa có ảnh */}
            {step === "idle" && (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`hud-card flex cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed p-10 text-center transition-all md:p-14 ${
                  dragOver
                    ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                    : "border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
                }`}
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-3xl">
                  🖼️
                </div>
                <div>
                  <p className="text-base font-semibold text-[var(--text)]">
                    Kéo &amp; thả hóa đơn vào đây
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    Hỗ trợ JPG, PNG, WEBP, HEIC trên cả laptop và điện thoại
                  </p>
                </div>

                <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }}
                    className="rounded-full bg-[var(--button-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
                  >
                    📁 Chọn ảnh từ thiết bị
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      cameraInputRef.current?.click();
                    }}
                    className="rounded-full border border-[var(--border)] bg-[var(--button-secondary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-hover)]"
                  >
                    📷 Chụp ảnh bill
                  </button>
                </div>
              </label>
            )}

            {/* Image Preview */}
            {(step === "preview" || step === "scanning" || step === "result") && imagePreview && (
              <div className="hud-card overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
                  <span className="text-sm font-semibold text-[var(--text)]">Ảnh hóa đơn</span>
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-full px-3 py-1 text-xs font-semibold text-[var(--text-muted)] transition hover:bg-[var(--primary-soft)] hover:text-[var(--primary)]"
                  >
                    ✕ Đổi ảnh
                  </button>
                </div>
                <div className="flex items-center justify-center bg-[var(--surface-soft)] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="Hóa đơn"
                    className="max-h-80 rounded-xl object-contain shadow"
                  />
                </div>
              </div>
            )}

            {/* Scan status */}
            {step === "scanning" && (
              <div className="hud-card rounded-3xl p-6">
                <div className="mb-3 flex items-center gap-2">
                  <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--primary)]" />
                  <span className="text-sm font-semibold text-[var(--primary)]">
                    Đang nhận diện nội dung hóa đơn...
                  </span>
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  AI đang bóc tách tên món hàng, số lượng và tổng tiền. Vui lòng đợi vài giây.
                </p>
              </div>
            )}

            {/* Result table */}
            {step === "result" && parsedData.items.length > 0 && (
              <>
                <div className="hud-card overflow-hidden rounded-3xl">
                  <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                    <div>
                      <h2 className="text-base font-bold text-[var(--text)]">
                        ✅ Nhận diện được {parsedData.items.length} sản phẩm
                      </h2>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        Kiểm tra lại thông tin trước khi chia tiền
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)]">
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            Sản phẩm
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            SL
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            Đơn giá
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            Thành tiền
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedData.items.map((item, idx) => (
                          <tr
                            key={item.id}
                            className={`border-b border-[var(--border)] transition hover:bg-[var(--primary-soft)] ${
                              idx % 2 === 0 ? "" : "bg-[var(--surface-soft)]"
                            }`}
                          >
                            <td className="px-4 py-3 font-medium text-[var(--text)]">{item.name}</td>
                            <td className="px-4 py-3 text-center text-[var(--text-muted)]">
                              {item.quantity}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {item.originalPrice && (
                                <span className="mr-1 text-xs text-[var(--text-muted)] line-through">
                                  {item.originalPrice.toLocaleString("vi-VN")}đ
                                </span>
                              )}
                              <span className="text-[var(--text)]">
                                {item.unitPrice.toLocaleString("vi-VN")}đ
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-[var(--text)]">
                              {item.totalPrice.toLocaleString("vi-VN")}đ
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Grand total */}
                  <div className="flex items-center justify-between bg-[var(--primary-soft)] px-5 py-4">
                    <span className="font-semibold text-[var(--text)]">Tổng cộng</span>
                    <span className="text-xl font-bold text-[var(--primary)]">
                      {parsedData.grandTotal.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                </div>

                {/* ── NÚT CHIA TIỀN NGAY PHÍA DƯỚI BẢNG NHẬN DIỆN ── */}
                {!showSplitPanel && (
                  <button
                    type="button"
                    onClick={() => setShowSplitPanel(true)}
                    className="w-full rounded-2xl bg-[var(--button-primary)] py-3.5 text-base font-bold text-[var(--button-primary-text)] shadow-sm transition hover:opacity-90 active:scale-[0.99]"
                  >
                    💸 Chia tiền cần tiêu
                  </button>
                )}

                {/* ── KHU VỰC CHIA TIỀN (NHẬP TÊN -> BẢNG CHECKBOX -> KẾT QUẢ) ── */}
                {showSplitPanel && (
                  <div className="hud-card flex flex-col gap-6 rounded-3xl border-2 border-[var(--primary)] p-5 md:p-6">
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                      <div>
                        <h3 className="text-lg font-bold text-[var(--text)]">
                          💸 Bảng Chia Tiền Hóa Đơn
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          Nhập tên từng người và tick chọn sản phẩm mỗi người sử dụng
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSplitPanel(false)}
                        className="rounded-full px-3 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-soft)]"
                      >
                        Thu gọn
                      </button>
                    </div>

                    {/* 1. Nhập tên những người tham gia */}
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[var(--text)]">
                        1. Nhập tên những người tham gia trong bill
                      </label>
                      <form onSubmit={handleAddParticipant} className="flex gap-2">
                        <input
                          type="text"
                          value={memberInput}
                          onChange={(e) => setMemberInput(e.target.value)}
                          placeholder="Nhập tên (VD: Linh, Nọc, Nhi...)"
                          className="flex-1 rounded-xl border border-[var(--border)] bg-transparent px-4 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--primary)]"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-[var(--button-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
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
                                onClick={() => handleRemoveParticipant(person.id)}
                                className="text-[var(--text-muted)] hover:text-[var(--danger)]"
                                title="Xóa người này"
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 2. Bảng ma trận: {Sản phẩm, Tên A, Tên B, Tên C, ...} */}
                    {participants.length > 0 ? (
                      <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--text)]">
                            2. Chọn món từng người sử dụng
                          </span>
                          {splitResult.unassignedCount > 0 && (
                            <span className="text-xs font-medium text-[var(--warning)]">
                              ⚠️ Còn {splitResult.unassignedCount} món chưa chọn người (
                              {splitResult.unassignedAmount.toLocaleString("vi-VN")}đ)
                            </span>
                          )}
                        </div>

                        <div className="overflow-x-auto rounded-2xl border border-[var(--border)]">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-[var(--border)] bg-[var(--surface-soft)]">
                                <th className="sticky left-0 z-10 bg-[var(--surface-soft)] px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                                  Sản phẩm
                                </th>
                                {participants.map((person) => (
                                  <th
                                    key={person.id}
                                    className="min-w-[90px] px-3 py-3 text-center text-xs font-bold text-[var(--text)]"
                                  >
                                    {person.name}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {parsedData.items.map((item, idx) => {
                                const checkedList = assignments[item.id] || [];
                                const isAllChecked =
                                  checkedList.length === participants.length &&
                                  participants.length > 0;

                                return (
                                  <tr
                                    key={item.id}
                                    className={`border-b border-[var(--border)] ${
                                      idx % 2 === 0
                                        ? "bg-[var(--surface)]"
                                        : "bg-[var(--surface-soft)]"
                                    }`}
                                  >
                                    <td className="sticky left-0 z-10 bg-inherit px-4 py-3">
                                      <div className="font-medium text-[var(--text)]">
                                        {item.name}
                                      </div>
                                      <div className="mt-1 flex items-center gap-2 text-xs">
                                        <span className="font-semibold text-[var(--primary)]">
                                          {item.totalPrice.toLocaleString("vi-VN")}đ
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => toggleAllRow(item.id)}
                                          className="text-[11px] text-[var(--text-muted)] underline hover:text-[var(--primary)]"
                                        >
                                          {isAllChecked ? "Bỏ chọn hết" : "Chọn cả nhóm"}
                                        </button>
                                      </div>
                                    </td>

                                    {participants.map((person) => {
                                      const isChecked = checkedList.includes(person.id);
                                      return (
                                        <td
                                          key={person.id}
                                          onClick={() => toggleCheck(item.id, person.id)}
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
                      <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--text-muted)]">
                        Hãy nhập tên ít nhất 1 người tham gia ở phía trên để hiện bảng chọn món.
                      </div>
                    )}

                    {/* 3. Trả ra kết quả ai bao nhiêu tiền */}
                    {participants.length > 0 && (
                      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)]">
                        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--primary-soft)] px-4 py-3">
                          <span className="text-sm font-bold text-[var(--text)]">
                            3. Kết quả số tiền từng người
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyResult}
                            className="rounded-full bg-[var(--button-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
                          >
                            {copied ? "✅ Đã copy" : "📋 Copy kết quả"}
                          </button>
                        </div>

                        {splitResult.hasDiscountOrFee && (
                          <div className="border-b border-[var(--border)] bg-[var(--warning-soft)] px-4 py-2 text-xs text-[var(--warning)]">
                            💡 Hóa đơn có giảm giá/phụ phí (Tổng món{" "}
                            {splitResult.itemsSum.toLocaleString("vi-VN")}đ → Tổng thanh toán{" "}
                            {parsedData.grandTotal.toLocaleString("vi-VN")}đ), tiền mỗi người đã
                            được tự động điều chỉnh theo tỷ lệ.
                          </div>
                        )}

                        <div className="divide-y divide-[var(--border)]">
                          {splitResult.summaryList.map((person) => (
                            <div
                              key={person.id}
                              className="flex items-center justify-between gap-4 bg-[var(--surface)] px-4 py-3.5"
                            >
                              <div>
                                <div className="font-bold text-[var(--text)]">{person.name}</div>
                                <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                                  {person.details.length > 0
                                    ? person.details
                                        .map((d) =>
                                          d.sharedWith > 1
                                            ? `${d.name} (1/${d.sharedWith})`
                                            : d.name
                                        )
                                        .join(", ")
                                    : "Chưa chọn món nào"}
                                </div>
                              </div>

                              <div className="shrink-0 text-right text-lg font-bold text-[var(--primary)]">
                                {person.finalTotal.toLocaleString("vi-VN")}đ
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* No results */}
            {step === "result" && parsedData.items.length === 0 && (
              <div className="rounded-3xl border border-[var(--warning)] bg-[var(--warning-soft)] p-6 text-center">
                <div className="mb-2 text-3xl">🔍</div>
                <p className="font-semibold text-[var(--warning)]">
                  Không nhận diện được sản phẩm nào
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Hãy chụp lại hóa đơn rõ nét, đủ sáng rồi thử quét lần nữa.
                </p>
              </div>
            )}
          </div>

          {/* ══ RIGHT: Instructions + Action panel ══ */}
          <div className="flex flex-col gap-4">
            {/* Action card */}
            <div className="hud-card rounded-3xl p-6">
              <h3 className="mb-4 text-base font-bold text-[var(--text)]">
                {step === "idle" && "🚀 Bắt đầu quét"}
                {step === "preview" && "📸 Sẵn sàng quét"}
                {step === "scanning" && "⏳ Đang xử lý..."}
                {step === "result" && "🎉 Hoàn tất!"}
              </h3>

              {step === "idle" && (
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-2xl bg-[var(--button-primary)] py-3 text-sm font-bold text-[var(--button-primary-text)] transition hover:opacity-90 active:scale-95"
                  >
                    📎 Chọn ảnh hóa đơn
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full rounded-2xl border border-[var(--border)] bg-[var(--button-secondary)] py-3 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-hover)]"
                  >
                    📷 Chụp ảnh trực tiếp
                  </button>
                </div>
              )}

              {step === "preview" && (
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={processOCR}
                    className="w-full rounded-2xl bg-[var(--button-primary)] py-3 text-sm font-bold text-[var(--button-primary-text)] transition hover:opacity-90 active:scale-95"
                  >
                    🔍 Bắt đầu quét bill
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-2xl border border-[var(--border)] bg-[var(--button-secondary)] py-3 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-hover)]"
                  >
                    🔄 Chọn ảnh khác
                  </button>
                </div>
              )}

              {step === "scanning" && (
                <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--primary-soft)] border-t-[var(--primary)]" />
                  <p className="text-sm text-[var(--text-muted)]">
                    AI đang đọc thông tin trên hóa đơn...
                  </p>
                </div>
              )}

              {step === "result" && (
                <div className="flex flex-col gap-3">
                  {!showSplitPanel && parsedData.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowSplitPanel(true)}
                      className="w-full rounded-2xl bg-[var(--button-primary)] py-3 text-sm font-bold text-[var(--button-primary-text)] transition hover:opacity-90 active:scale-95"
                    >
                      💸 Chia tiền cần tiêu
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={reset}
                    className="w-full rounded-2xl border border-[var(--border)] bg-[var(--button-secondary)] py-3 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-hover)]"
                  >
                    🔄 Quét hóa đơn mới
                  </button>
                </div>
              )}
            </div>

            {/* Tips card */}
            <div className="hud-card rounded-3xl p-5">
              <h4 className="mb-3 text-sm font-bold text-[var(--text)]">💡 Mẹo chụp tốt hơn</h4>
              <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                {[
                  "Đặt bill trên nền phẳng, màu tương phản",
                  "Đủ ánh sáng, không có bóng đổ",
                  "Chụp thẳng góc, không nghiêng",
                  "Chữ phải rõ nét, không bị nhòe",
                  "Ảnh chứa toàn bộ hóa đơn",
                ].map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 text-[var(--primary)]">✓</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* How it works */}
            <div className="hud-card rounded-3xl p-5">
              <h4 className="mb-3 text-sm font-bold text-[var(--text)]">⚙️ Hoạt động thế nào?</h4>
              <div className="space-y-3">
                {[
                  ["1", "Tải ảnh hoặc chụp hóa đơn"],
                  ["2", "AI nhận diện tên sản phẩm và giá"],
                  ["3", "Kiểm tra lại số lượng, đơn giá"],
                  ["4", "Bấm Chia tiền & tick chọn từng món"],
                ].map(([num, text]) => (
                  <div key={num} className="flex items-center gap-3">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-xs font-bold text-[var(--primary)]">
                      {num}
                    </div>
                    <span className="text-sm text-[var(--text-muted)]">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </RequireAuth>
  );
}