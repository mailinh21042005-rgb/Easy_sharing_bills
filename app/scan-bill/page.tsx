"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { authClient } from "@/lib/auth-client";
import BillUploadCard from "@/components/scan-bill/BillUploadCard";
import ScanGuideCard from "@/components/scan-bill/ScanGuideCard";
import BillSplitCard from "@/components/scan-bill/BillSplitCard";
import {
  BillAssignments,
  BillItem,
  ExtraDiscount,
  ParsedBillData,
  Participant,
  calculateBillSplit,
  calculateExtraDiscountAmount,
  compressImageFile,
  formatVND,
} from "@/components/scan-bill/types";
import { authClient } from "@/lib/auth-client";

const DEFAULT_EXTRA_DISCOUNT: ExtraDiscount = { type: "amount", value: 0 };

export default function ScanBillPage() {
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const [step, setStep] = useState<"idle" | "preview" | "scanning" | "result">("idle");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedBillData>({
    items: [],
    grandTotal: 0,
  });
  const [extraDiscount, setExtraDiscount] = useState<ExtraDiscount>(
    DEFAULT_EXTRA_DISCOUNT
  );
  const [error, setError] = useState("");

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [assignments, setAssignments] = useState<BillAssignments>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const scanIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasSeededUserRef = useRef(false);

  const isScanning = step === "scanning";
  const currentUserId = session?.user.id ? String(session.user.id) : null;
  const currentUserName =
    session?.user.ten?.trim() || session?.user.name?.trim() || "";

  // Tự động thêm người dùng đang đăng nhập vào danh sách chia bill
  useEffect(() => {
    if (hasSeededUserRef.current || !session?.user) return;
    const displayName = (session.user.ten || session.user.name || "").trim();
    if (displayName) {
      hasSeededUserRef.current = true;
      setParticipants([
        {
          id: session.user.id,
          name: displayName,
        },
      ]);
    }
  }, [session]);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  // Hủy request đang chạy nếu người dùng rời trang
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const extraDiscountAmount = useMemo(
    () => calculateExtraDiscountAmount(parsedData.grandTotal, extraDiscount),
    [parsedData.grandTotal, extraDiscount]
  );

  const finalTotal = useMemo(
    () => Math.max(0, parsedData.grandTotal - extraDiscountAmount),
    [parsedData.grandTotal, extraDiscountAmount]
  );

  const loadFile = (file?: File | null) => {
    if (isScanning || !file) return;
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
    setExtraDiscount(DEFAULT_EXTRA_DISCOUNT);
    setAssignments({});
    setStep("preview");
  };

  const processOCR = async () => {
    if (!selectedFile || isScanning) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const currentScanId = ++scanIdRef.current;

    setStep("scanning");
    setError("");

    try {
      const optimizedFile = await compressImageFile(selectedFile);
      if (scanIdRef.current !== currentScanId) return;

      const formData = new FormData();
      formData.append("billImage", optimizedFile);

      const response = await fetch("/api/scan-bill", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      const result = await response.json();

      if (scanIdRef.current !== currentScanId) return;

      if (!response.ok) {
        throw new Error(result.error || "Không thể xử lý hóa đơn. Vui lòng thử lại.");
      }
      if (!result.data || !Array.isArray(result.data.items)) {
        throw new Error("Dữ liệu hóa đơn trả về không hợp lệ.");
      }

      setParsedData({
        items: result.data.items.map(
          (item: Omit<BillItem, "id"> & { id?: string }, index: number) => ({
            ...item,
            id: item.id ?? `${item.name}-${index}`,
          })
        ),
        grandTotal: Number(result.data.grandTotal) || 0,
      });
      setExtraDiscount(DEFAULT_EXTRA_DISCOUNT);
      setAssignments({});
      setStep("result");
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        scanIdRef.current !== currentScanId
      ) {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối máy chủ. Vui lòng thử lại."
      );
      setStep("preview");
    }
  };

  const reset = () => {
    if (isScanning) return;
    scanIdRef.current += 1;
    abortControllerRef.current?.abort();
    setStep("idle");
    setImagePreview(null);
    setSelectedFile(null);
    setParsedData({ items: [], grandTotal: 0 });
    setExtraDiscount(DEFAULT_EXTRA_DISCOUNT);
    setAssignments({});
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleAddItem = (newItem: Omit<BillItem, "id">) => {
    const createdItem: BillItem = {
      ...newItem,
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setParsedData((prev) => ({
      items: [...prev.items, createdItem],
      grandTotal: prev.grandTotal + createdItem.totalPrice,
    }));
  };

  const handleDeleteItem = (itemId: string) => {
    setParsedData((prev) => {
      const target = prev.items.find((it) => it.id === itemId);
      const removedAmount = target ? Number(target.totalPrice) || 0 : 0;
      return {
        items: prev.items.filter((it) => it.id !== itemId),
        grandTotal: Math.max(0, prev.grandTotal - removedAmount),
      };
    });
    setAssignments((prev) => {
      const updated = { ...prev };
      delete updated[itemId];
      return updated;
    });
  };

  const handleAddParticipant = (name: string) => {
    setParticipants((prev) => [
      ...prev,
      {
        id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
      },
    ]);
  };

  const handleRemoveParticipant = (memberId: string) => {
    setParticipants((prev) => prev.filter((p) => p.id !== memberId));
    setAssignments((prev) => {
      const updated: BillAssignments = {};
      for (const itemId of Object.keys(prev)) {
        const rest = { ...prev[itemId] };
        delete rest[memberId];
        updated[itemId] = rest;
      }
      return updated;
    });
  };

  const handleUpdatePortion = (itemId: string, memberId: string, portion: number) => {
    const cleanPortion = Math.max(0, Math.round(portion * 100) / 100);
    setAssignments((prev) => {
      const currentRow = { ...(prev[itemId] || {}) };
      if (cleanPortion <= 0) {
        delete currentRow[memberId];
      } else {
        currentRow[memberId] = cleanPortion;
      }
      return {
        ...prev,
        [itemId]: currentRow,
      };
    });
  };

  const toggleCheck = (itemId: string, memberId: string) => {
    const currentPortion = assignments[itemId]?.[memberId] || 0;
    handleUpdatePortion(itemId, memberId, currentPortion > 0 ? 0 : 1);
  };

  const toggleAllRow = (itemId: string) => {
    setAssignments((prev) => {
      const currentRow = prev[itemId] || {};
      const allActive =
        participants.length > 0 &&
        participants.every((p) => (currentRow[p.id] || 0) > 0);

      if (allActive) {
        return { ...prev, [itemId]: {} };
      }

      const nextRow: Record<string, number> = {};
      participants.forEach((p) => {
        nextRow[p.id] = 1;
      });
      return { ...prev, [itemId]: nextRow };
    });
  };

  const splitResult = useMemo(
    () =>
      calculateBillSplit(
        parsedData.items,
        finalTotal,
        participants,
        assignments
      ),
    [parsedData.items, finalTotal, participants, assignments]
  );

  return (
    <RequireAuth message="Vui lòng đăng nhập để sử dụng tính năng quét bill.">
      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
        {/* Header gọn 1 dòng đồng bộ Dashboard */}
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">
              ✦ Quét &amp; Chia Bill
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
              Quét hóa đơn, chia tiền gọn lẹ
            </h1>
          </div>

          <p className="text-xs font-medium text-[var(--text-muted)]">
            {step === "result" && parsedData.items.length > 0 ? (
              <>
                Tổng thanh toán:{" "}
                <span className="font-bold text-[var(--text)]">
                  {formatVND(finalTotal)}
                </span>{" "}
                · {parsedData.items.length} món
              </>
            ) : (
              "Hỗ trợ tải ảnh từ máy tính & chụp trực tiếp trên điện thoại"
            )}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm font-medium text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        {/* Input file ẩn cho thiết bị và camera — khóa khi đang quét */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          disabled={isScanning}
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
          disabled={isScanning}
          className="hidden"
          onChange={(e) => {
            loadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {/* BENTO GRID 12 CỘT */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <BillUploadCard
            step={step}
            imagePreview={imagePreview}
            onFileSelect={loadFile}
            onPickFile={() => !isScanning && fileInputRef.current?.click()}
            onCaptureCamera={() => !isScanning && cameraInputRef.current?.click()}
            onScan={processOCR}
            onReset={reset}
          />

          <ScanGuideCard
            step={step}
            onPickFile={() => !isScanning && fileInputRef.current?.click()}
            onCaptureCamera={() => !isScanning && cameraInputRef.current?.click()}
            onReset={reset}
          />

          {step === "result" && (
            <BillSplitCard
              items={parsedData.items}
              baseBillTotal={parsedData.grandTotal}
              finalTotal={finalTotal}
              extraDiscount={extraDiscount}
              extraDiscountAmount={extraDiscountAmount}
              participants={participants}
              assignments={assignments}
              splitResult={splitResult}
              onChangeExtraDiscount={setExtraDiscount}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onToggleCheck={toggleCheck}
              onUpdatePortion={handleUpdatePortion}
              onToggleAllRow={toggleAllRow}
              onAddItem={handleAddItem}
              onDeleteItem={handleDeleteItem}
            />
          )}
        </div>
      </main>
    </RequireAuth>
  );
}