"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import BillUploadCard from "@/components/scan-bill/BillUploadCard";
import ScanGuideCard from "@/components/scan-bill/ScanGuideCard";
import BillSplitCard from "@/components/scan-bill/BillSplitCard";
import {
  BillItem,
  ParsedBillData,
  Participant,
  PersonSummary,
  compressImageFile,
  formatVND,
} from "@/components/scan-bill/types";

export default function ScanBillPage() {
  const [step, setStep] = useState<"idle" | "preview" | "scanning" | "result">("idle");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedBillData>({
    items: [],
    grandTotal: 0,
  });
  const [error, setError] = useState("");

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [assignments, setAssignments] = useState<Record<string, string[]>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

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
    setAssignments({});
    setStep("preview");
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
        items: result.data.items.map(
          (item: Omit<BillItem, "id"> & { id?: string }, index: number) => ({
            ...item,
            id: item.id ?? `${item.name}-${index}`,
          })
        ),
        grandTotal: Number(result.data.grandTotal) || 0,
      });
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
      const updated: Record<string, string[]> = {};
      for (const itemId of Object.keys(prev)) {
        updated[itemId] = prev[itemId].filter((id) => id !== memberId);
      }
      return updated;
    });
  };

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
                Tổng hóa đơn:{" "}
                <span className="font-bold text-[var(--text)]">
                  {formatVND(parsedData.grandTotal)}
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

        {/* Input file ẩn cho thiết bị và camera */}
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

        {/* BENTO GRID 12 CỘT */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <BillUploadCard
            step={step}
            imagePreview={imagePreview}
            onFileSelect={loadFile}
            onPickFile={() => fileInputRef.current?.click()}
            onCaptureCamera={() => cameraInputRef.current?.click()}
            onScan={processOCR}
            onReset={reset}
          />

          <ScanGuideCard
            step={step}
            onPickFile={() => fileInputRef.current?.click()}
            onCaptureCamera={() => cameraInputRef.current?.click()}
            onReset={reset}
          />

          {step === "result" && (
            <BillSplitCard
              items={parsedData.items}
              grandTotal={parsedData.grandTotal}
              participants={participants}
              assignments={assignments}
              splitResult={splitResult}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onToggleCheck={toggleCheck}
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