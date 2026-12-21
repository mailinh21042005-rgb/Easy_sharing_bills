"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import RequireAuth from "@/components/RequireAuth";
import { authClient } from "@/lib/auth-client";
import BillUploadCard from "@/components/scan-bill/BillUploadCard";
import ScanGuideCard from "@/components/scan-bill/ScanGuideCard";
import BillSplitCard from "@/components/scan-bill/BillSplitCard";
import {
  BillAssignments,
  BillItem,
  ExtraDiscount,
  GroupOption,
  ParsedBillData,
  Participant,
  calculateBillSplit,
  calculateExtraDiscountAmount,
  compressImageFile,
  formatVND,
} from "@/components/scan-bill/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
const DEFAULT_EXTRA_DISCOUNT: ExtraDiscount = { type: "amount", value: 0 };

interface ApiGroupItem {
  id: number;
  name: string;
  members?: unknown[];
  role?: string;
}

interface ApiGroupMemberItem {
  id: string | number;
  name: string;
  role?: string | null;
  avatar?: string | null;
}

function ScanBillPageContent() {
  const { data: session } = authClient.useSession();
  const searchParams = useSearchParams();
  const currentUserId = session?.user?.id ? String(session.user.id) : null;

  const rawGroupIdParam = searchParams.get("groupId");
  const initialGroupId = useMemo(() => {
    if (!rawGroupIdParam) return null;
    const parsed = Number(rawGroupIdParam);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }, [rawGroupIdParam]);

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
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [assignments, setAssignments] = useState<BillAssignments>({});

  // State liên kết nhóm
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [isLoadingGroupMembers, setIsLoadingGroupMembers] = useState(false);
  const [groupError, setGroupError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const scanIdRef = useRef(0);
  const groupFetchIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasSeededUserRef = useRef(false);
  const hasInitializedGroupQueryRef = useRef(false);

  const isScanning = step === "scanning";

  const applyGroupMembers = useCallback((nextMembers: Participant[]) => {
    const allowedIds = new Set(nextMembers.map((m) => m.id));
    setParticipants(nextMembers);
    setAssignments((prev) => {
      const updated: BillAssignments = {};
      for (const itemId of Object.keys(prev)) {
        const nextRow: Record<string, number> = {};
        for (const [memberId, portion] of Object.entries(prev[itemId])) {
          if (allowedIds.has(memberId)) {
            nextRow[memberId] = portion;
          }
        }
        updated[itemId] = nextRow;
      }
      return updated;
    });
  }, []);

  const fetchAndApplyGroupMembers = useCallback(
    async (groupId: number) => {
      const requestId = ++groupFetchIdRef.current;
      try {
        const res = await fetch(`${API_BASE}/api/groups/${groupId}/members`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (groupFetchIdRef.current !== requestId) return;

        if (!res.ok) {
          throw new Error(
            data?.error || "Không thể tải danh sách thành viên nhóm."
          );
        }

        const nextMembers: Participant[] = Array.isArray(data)
          ? (data as ApiGroupMemberItem[]).map((m) => ({
              id: String(m.id),
              userId: String(m.id),
              name: m.name || "Thành viên",
              role: m.role ?? null,
              avatar: m.avatar ?? null,
            }))
          : [];

        applyGroupMembers(nextMembers);
        setSelectedGroupId(groupId);
        setGroupError("");
      } catch (err) {
        if (groupFetchIdRef.current !== requestId) return;
        setGroupError(
          err instanceof Error
            ? err.message
            : "Lỗi kết nối khi tải thành viên nhóm."
        );
      } finally {
        if (groupFetchIdRef.current === requestId) {
          setIsLoadingGroupMembers(false);
        }
      }
    },
    [applyGroupMembers]
  );

  // Tải danh sách nhóm của user đang đăng nhập
  useEffect(() => {
    if (!currentUserId) return;
    let isCancelled = false;

    fetch(`${API_BASE}/api/users/${currentUserId}/groups`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Không thể tải danh sách nhóm.");
        return res.json();
      })
      .then((data: ApiGroupItem[]) => {
        if (isCancelled || !Array.isArray(data)) return;
        setGroups(
          data.map((g) => ({
            id: g.id,
            name: g.name,
            memberCount: Array.isArray(g.members) ? g.members.length : 0,
            role: g.role,
          }))
        );
      })
      .catch((err) => {
        if (!isCancelled) {
          console.error("Lỗi tải danh sách nhóm:", err);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingGroups(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [currentUserId]);

  // Nếu đi từ trang chi tiết nhóm (/scan-bill?groupId=...), tự động tải thành viên nhóm
  useEffect(() => {
    if (!currentUserId || hasInitializedGroupQueryRef.current) return;

    if (initialGroupId !== null) {
      hasInitializedGroupQueryRef.current = true;
      hasSeededUserRef.current = true;

      const requestId = ++groupFetchIdRef.current;
      let isCancelled = false;

      fetch(`${API_BASE}/api/groups/${initialGroupId}/members`, {
        cache: "no-store",
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) {
            throw new Error(
              data?.error || "Không thể tải danh sách thành viên nhóm."
            );
          }
          return data as ApiGroupMemberItem[];
        })
        .then((data) => {
          if (isCancelled || groupFetchIdRef.current !== requestId) return;
          const nextMembers: Participant[] = Array.isArray(data)
            ? data.map((m) => ({
                id: String(m.id),
                userId: String(m.id),
                name: m.name || "Thành viên",
                role: m.role ?? null,
                avatar: m.avatar ?? null,
              }))
            : [];
          applyGroupMembers(nextMembers);
          setSelectedGroupId(initialGroupId);
          setGroupError("");
        })
        .catch((err) => {
          if (isCancelled || groupFetchIdRef.current !== requestId) return;
          setGroupError(
            err instanceof Error
              ? err.message
              : "Lỗi kết nối khi tải thành viên nhóm."
          );
          // Fallback: giữ người dùng hiện tại để vẫn chia lẻ bình thường
          const displayName = (
            session?.user?.ten ||
            session?.user?.name ||
            ""
          ).trim();
          if (displayName) {
            setParticipants([
              { id: currentUserId, userId: currentUserId, name: displayName },
            ]);
          }
        });

      return () => {
        isCancelled = true;
      };
    }

    // Không có groupId trên URL -> tự thêm người dùng đang đăng nhập (chia lẻ)
    if (!hasSeededUserRef.current && session?.user) {
      const displayName = (session.user.ten || session.user.name || "").trim();
      if (displayName) {
        hasSeededUserRef.current = true;
        setParticipants([
          {
            id: currentUserId,
            userId: currentUserId,
            name: displayName,
          },
        ]);
      }
    }
  }, [currentUserId, initialGroupId, session, applyGroupMembers]);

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

  const handleSelectGroup = (groupId: number | null) => {
    setGroupError("");

    if (groupId === null) {
      groupFetchIdRef.current += 1;
      setSelectedGroupId(null);
      setIsLoadingGroupMembers(false);
      // Chuyển về chia lẻ: chỉ giữ userId của tài khoản đang đăng nhập
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          userId: p.userId === currentUserId ? currentUserId : null,
        }))
      );
      return;
    }

    setIsLoadingGroupMembers(true);
    void fetchAndApplyGroupMembers(groupId);
  };

  const handleReloadGroupMembers = () => {
    if (selectedGroupId === null) return;
    setIsLoadingGroupMembers(true);
    setGroupError("");
    void fetchAndApplyGroupMembers(selectedGroupId);
  };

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
    setDueDate("");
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

      const response = await fetch(`${API_BASE}/api/scan-bill`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      const result = await response.json();

      if (scanIdRef.current !== currentScanId) return;

      if (!response.ok) {
        throw new Error(
          result.error || "Không thể xử lý hóa đơn. Vui lòng thử lại."
        );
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
    setDueDate("");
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

  const handleUpdateItem = (
    itemId: string,
    updated: { name: string; quantity: number; unitPrice: number }
  ) => {
    setParsedData((prev) => {
      const target = prev.items.find((it) => it.id === itemId);
      if (!target) return prev;

      const cleanName = updated.name.trim();
      const quantity = Math.max(1, Math.round(Number(updated.quantity) || 1));
      const unitPrice = Math.max(0, Math.round(Number(updated.unitPrice) || 0));
      const totalPrice = quantity * unitPrice;
      const delta = totalPrice - (Number(target.totalPrice) || 0);

      const nextItems = prev.items.map((it) =>
        it.id === itemId
          ? {
              ...it,
              name: cleanName || it.name,
              quantity,
              unitPrice,
              originalPrice:
                it.originalPrice && it.originalPrice > unitPrice
                  ? it.originalPrice
                  : null,
              totalPrice,
            }
          : it
      );

      return {
        items: nextItems,
        grandTotal: Math.max(0, prev.grandTotal + delta),
      };
    });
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
        userId: null,
        name,
      },
    ]);
  };

  const handleUpdateParticipant = (memberId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setParticipants((prev) =>
      prev.map((p) => (p.id === memberId ? { ...p, name: trimmed } : p))
    );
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

  const handleUpdatePortion = (
    itemId: string,
    memberId: string,
    portion: number
  ) => {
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

  const selectedGroupName =
    selectedGroupId !== null
      ? groups.find((g) => g.id === selectedGroupId)?.name ??
        `#${selectedGroupId}`
      : null;

  return (
    <RequireAuth message="Vui lòng đăng nhập để sử dụng tính năng quét bill.">
      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
        {/* Header gọn 1 dòng đồng bộ Dashboard */}
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-(--primary)">
              ✦ Quét &amp; Chia Bill
              {selectedGroupName ? ` · Nhóm ${selectedGroupName}` : ""}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-(--text) sm:text-3xl">
              Quét hóa đơn, chia tiền gọn lẹ
            </h1>
          </div>

          <p className="text-xs font-medium text-(--text-muted)">
            {step === "result" && parsedData.items.length > 0 ? (
              <>
                Tổng thanh toán:{" "}
                <span className="font-bold text-(--text)">
                  {formatVND(finalTotal)}
                </span>{" "}
                · {parsedData.items.length} món
              </>
            ) : selectedGroupName ? (
              <>
                Đã nạp sẵn {participants.length} thành viên nhóm{" "}
                <span className="font-bold text-(--text)">
                  {selectedGroupName}
                </span>
              </>
            ) : (
              "Hỗ trợ tải ảnh từ máy tính & chụp trực tiếp trên điện thoại"
            )}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-(--danger) bg-(--danger-soft) px-4 py-3 text-sm font-medium text-(--danger)"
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
              dueDate={dueDate}
              participants={participants}
              assignments={assignments}
              splitResult={splitResult}
              groups={groups}
              selectedGroupId={selectedGroupId}
              isLoadingGroups={isLoadingGroups}
              isLoadingGroupMembers={isLoadingGroupMembers}
              groupError={groupError}
              onSelectGroup={handleSelectGroup}
              onReloadGroupMembers={handleReloadGroupMembers}
              onChangeDueDate={setDueDate}
              onChangeExtraDiscount={setExtraDiscount}
              onAddParticipant={handleAddParticipant}
              onUpdateParticipant={handleUpdateParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onToggleCheck={toggleCheck}
              onUpdatePortion={handleUpdatePortion}
              onToggleAllRow={toggleAllRow}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
            />
          )}
        </div>
      </main>
    </RequireAuth>
  );
}

export default function ScanBillPage() {
  return (
    <Suspense
      fallback={
        <p className="py-20 text-center text-sm text-(--text-muted)">
          Đang tải trang quét hóa đơn...
        </p>
      }
    >
      <ScanBillPageContent />
    </Suspense>
  );
}