import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createBillCreatedNotifications } from "@/lib/bill-notifications";

interface IncomingBillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  originalPrice?: number | null;
  totalPrice: number;
}

interface IncomingParticipant {
  id: string;
  userId?: string | null;
  name: string;
  finalTotal?: number;
}

function getTodayVNDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

function parseDueDate(raw: unknown): Date | null | "INVALID" | "PAST" {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") return "INVALID";

  const trimmed = raw.trim();
  if (!trimmed) return null;

  const todayVN = getTodayVNDateString();

  // Định dạng YYYY-MM-DD từ <input type="date" /> -> cuối ngày theo giờ Việt Nam
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-").map(Number);
    const check = new Date(Date.UTC(y, m - 1, d));
    if (
      check.getUTCFullYear() !== y ||
      check.getUTCMonth() !== m - 1 ||
      check.getUTCDate() !== d
    ) {
      return "INVALID";
    }
    if (trimmed < todayVN) return "PAST";

    const parsed = new Date(`${trimmed}T23:59:59+07:00`);
    return Number.isNaN(parsed.getTime()) ? "INVALID" : parsed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "INVALID";
  if (getTodayVNDateString(parsed) < todayVN) return "PAST";

  return parsed;
}

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const currentUserId = String(session.user.id);

    const bills = await prisma.bill.findMany({
      where: {
        OR: [
          { created_by: currentUserId },
          { participants: { some: { user_id: currentUserId } } },
        ],
      },
      include: {
        group: {
          select: { name: true },
        },
        participants: {
          select: {
            user_id: true,
            total_owed: true,
            is_paid: true,
          },
        },
        _count: {
          select: { items: true },
        },
      },
      orderBy: { created_at: "desc" },
      take: 200,
    });

    const formatted = bills.map((bill) => {
      const myPart = bill.participants.find(
        (p) => p.user_id === currentUserId
      );
      const amount = myPart
        ? myPart.total_owed
        : bill.participants.length > 0
          ? 0
          : bill.grand_total;

      return {
        id: String(bill.id),
        createdAt: bill.created_at.toISOString(),
        dueDate: bill.due_date ? bill.due_date.toISOString() : null,
        title: bill.title || "Hóa đơn chia tiền",
        amount,
        grandTotal: bill.grand_total,
        itemCount: bill._count.items,
        groupId: bill.group_id,
        groupName: bill.group?.name ?? null,
        isPaid: myPart?.is_paid ?? false,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Lỗi lấy danh sách hóa đơn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải lịch sử chi tiêu." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json(
        { error: "Bạn chưa đăng nhập." },
        { status: 401 }
      );
    }

    const currentUserId = String(session.user.id);
    const creatorName = (
      session.user.ten ||
      session.user.name ||
      "Thành viên"
    ).trim();
    const body = await req.json();

    const title = String(body.title ?? "Hóa đơn chia tiền")
      .trim()
      .slice(0, 150);
    const itemsSum = Math.max(0, Math.round(Number(body.itemsSum ?? 0)));
    const grandTotal = Math.round(Number(body.grandTotal ?? 0));

    if (!Number.isFinite(grandTotal) || grandTotal <= 0) {
      return NextResponse.json(
        { error: "Tổng tiền hóa đơn không hợp lệ." },
        { status: 400 }
      );
    }

    // Kiểm tra và chuẩn hóa groupId
    let groupId: number | null = null;
    if (
      body.groupId !== undefined &&
      body.groupId !== null &&
      body.groupId !== ""
    ) {
      const parsedGroupId = Number(body.groupId);
      if (!Number.isInteger(parsedGroupId) || parsedGroupId <= 0) {
        return NextResponse.json(
          { error: "Mã nhóm không hợp lệ." },
          { status: 400 }
        );
      }
      groupId = parsedGroupId;
    }

    // Kiểm tra và chuẩn hóa dueDate (hạn chuyển tiền)
    const parsedDueDate = parseDueDate(body.dueDate);
    if (parsedDueDate === "INVALID") {
      return NextResponse.json(
        { error: "Ngày hạn chuyển tiền không hợp lệ." },
        { status: 400 }
      );
    }
    if (parsedDueDate === "PAST") {
      return NextResponse.json(
        { error: "Hạn chuyển tiền không được là ngày trong quá khứ." },
        { status: 400 }
      );
    }

    // Nếu chia cho nhóm, kiểm tra quyền thành viên và lấy tên nhóm + danh sách user_id hợp lệ
    let groupName: string | null = null;
    const groupMemberIds = new Set<string>();
    if (groupId !== null) {
      const requester = await prisma.groupMember.findUnique({
        where: {
          group_id_user_id: {
            group_id: groupId,
            user_id: currentUserId,
          },
        },
        select: {
          user_id: true,
          group: { select: { name: true } },
        },
      });

      if (!requester) {
        return NextResponse.json(
          { error: "Bạn không phải thành viên của nhóm này." },
          { status: 403 }
        );
      }

      groupName = requester.group.name;

      const members = await prisma.groupMember.findMany({
        where: { group_id: groupId },
        select: { user_id: true },
      });
      for (const m of members) {
        groupMemberIds.add(m.user_id);
      }
    }

    const incomingItems: IncomingBillItem[] = Array.isArray(body.items)
      ? body.items
      : [];
    const incomingParticipants: IncomingParticipant[] = Array.isArray(
      body.participants
    )
      ? body.participants
      : [];
    const assignments: Record<string, Record<string, number>> =
      body.assignments && typeof body.assignments === "object"
        ? body.assignments
        : {};

    // Chuẩn hóa món hàng và tính lại số tiền từng người tại server để khớp tuyệt đối grandTotal
    const normalizedItems = incomingItems.map((item) => {
      const quantity = Math.max(1, Math.round(Number(item.quantity) || 1));
      const unitPrice = Math.max(0, Math.round(Number(item.unitPrice) || 0));
      const totalPrice = Math.max(
        0,
        Math.round(Number(item.totalPrice) || unitPrice * quantity)
      );
      return {
        clientId: String(item.id),
        name: String(item.name || "Món hàng").trim().slice(0, 200),
        quantity,
        unitPrice,
        originalPrice:
          item.originalPrice !== null && item.originalPrice !== undefined
            ? Math.round(Number(item.originalPrice))
            : null,
        totalPrice,
      };
    });

    const computedItemsSum = normalizedItems.reduce(
      (sum, it) => sum + it.totalPrice,
      0
    );
    const effectiveItemsSum = computedItemsSum || itemsSum || grandTotal;
    const adjustmentRatio =
      computedItemsSum > 0 ? grandTotal / computedItemsSum : 1;

    const validParticipantIds = new Set(
      incomingParticipants.map((p) => String(p.id))
    );
    const rawTotalByParticipant = new Map<string, number>();
    for (const p of incomingParticipants) {
      rawTotalByParticipant.set(String(p.id), 0);
    }

    const itemShareDrafts: Array<{
      clientItemId: string;
      clientParticipantId: string;
      portion: number;
      shareAmount: number;
    }> = [];

    for (const item of normalizedItems) {
      const row = assignments[item.clientId];
      if (!row || typeof row !== "object") continue;

      const entries = Object.entries(row).filter(
        ([clientMemberId, portion]) =>
          validParticipantIds.has(clientMemberId) && Number(portion) > 0
      );

      const totalPortions = entries.reduce(
        (sum, [, portion]) => sum + Number(portion),
        0
      );
      if (totalPortions <= 0) continue;

      for (const [clientMemberId, rawPortion] of entries) {
        const portion = Number(rawPortion);
        const rawShare = (item.totalPrice * portion) / totalPortions;
        rawTotalByParticipant.set(
          clientMemberId,
          (rawTotalByParticipant.get(clientMemberId) ?? 0) + rawShare
        );
        itemShareDrafts.push({
          clientItemId: item.clientId,
          clientParticipantId: clientMemberId,
          portion,
          shareAmount: Math.round(rawShare),
        });
      }
    }

    const createdBill = await prisma.$transaction(
      async (tx) => {
        // 1. Tạo bản ghi Bill (gắn group_id và due_date nếu có)
        const bill = await tx.bill.create({
          data: {
            title: title || "Hóa đơn chia tiền",
            items_sum: effectiveItemsSum,
            grand_total: grandTotal,
            created_by: currentUserId,
            group_id: groupId,
            due_date: parsedDueDate,
          },
        });

        // 2. Tạo các BillItem và lưu map clientId -> dbId
        const itemIdMap = new Map<string, number>();
        for (const item of normalizedItems) {
          const createdItem = await tx.billItem.create({
            data: {
              bill_id: bill.id,
              name: item.name,
              quantity: item.quantity,
              unit_price: item.unitPrice,
              original_price: item.originalPrice,
              total_price: item.totalPrice,
            },
          });
          itemIdMap.set(item.clientId, createdItem.id);
        }

        // 3. Tạo các BillParticipant và liên kết user_id cho tất cả thành viên hợp lệ trong nhóm
        const participantIdMap = new Map<string, number>();
        const linkedUserIds = new Set<string>();
        const recipients: Array<{ userId: string; totalOwed: number }> = [];
        let myOwedAmount: number | null = null;

        for (const person of incomingParticipants) {
          const clientId = String(person.id);
          const cleanName = String(person.name || "Thành viên")
            .trim()
            .slice(0, 100);
          const rawTotal = rawTotalByParticipant.get(clientId) ?? 0;
          const totalOwed = Math.max(0, Math.round(rawTotal * adjustmentRatio));

          const requestedUserId =
            typeof person.userId === "string" && person.userId.trim()
              ? person.userId.trim()
              : null;

          let resolvedUserId: string | null = null;
          if (groupId !== null) {
            if (requestedUserId && groupMemberIds.has(requestedUserId)) {
              resolvedUserId = requestedUserId;
            } else if (groupMemberIds.has(clientId)) {
              resolvedUserId = clientId;
            }
          } else if (
            requestedUserId === currentUserId ||
            clientId === currentUserId
          ) {
            resolvedUserId = currentUserId;
          }

          const createdParticipant = await tx.billParticipant.create({
            data: {
              bill_id: bill.id,
              user_id: resolvedUserId,
              name: cleanName,
              total_owed: totalOwed,
              is_paid: false,
            },
          });

          participantIdMap.set(clientId, createdParticipant.id);
          if (resolvedUserId) {
            linkedUserIds.add(resolvedUserId);
            if (resolvedUserId === currentUserId) {
              myOwedAmount = totalOwed;
            } else if (totalOwed > 0) {
              recipients.push({ userId: resolvedUserId, totalOwed });
            }
          }
        }

        // 4. Tạo các BillItemShare (chống trùng cặp bill_item_id + participant_id)
        const seenPairs = new Set<string>();
        const shareRows: Array<{
          bill_item_id: number;
          participant_id: number;
          portion: number;
          share_amount: number;
        }> = [];

        for (const draft of itemShareDrafts) {
          const dbItemId = itemIdMap.get(draft.clientItemId);
          const dbParticipantId = participantIdMap.get(
            draft.clientParticipantId
          );
          if (!dbItemId || !dbParticipantId) continue;

          const pairKey = `${dbItemId}-${dbParticipantId}`;
          if (seenPairs.has(pairKey)) continue;
          seenPairs.add(pairKey);

          shareRows.push({
            bill_item_id: dbItemId,
            participant_id: dbParticipantId,
            portion: draft.portion,
            share_amount: draft.shareAmount,
          });
        }

        if (shareRows.length > 0) {
          await tx.billItemShare.createMany({ data: shareRows });
        }

        return {
          id: String(bill.id),
          createdAt: bill.created_at.toISOString(),
          dueDate: bill.due_date ? bill.due_date.toISOString() : null,
          title: bill.title || "Hóa đơn chia tiền",
          amount:
            myOwedAmount !== null
              ? myOwedAmount
              : incomingParticipants.length > 0
                ? 0
                : bill.grand_total,
          grandTotal: bill.grand_total,
          itemCount: normalizedItems.length,
          groupId: bill.group_id,
          linkedUsersCount: linkedUserIds.size,
          recipients,
        };
      },
      { maxWait: 10000, timeout: 15000 }
    );

    // 5. Gửi thông báo hóa đơn mới ngoài transaction để không giữ khóa DB
    let notifiedUsersCount = 0;
    if (createdBill.recipients.length > 0) {
      try {
        notifiedUsersCount = await createBillCreatedNotifications({
          billId: Number(createdBill.id),
          title: createdBill.title,
          groupId: createdBill.groupId,
          groupName,
          creatorName,
          dueDate: createdBill.dueDate ? new Date(createdBill.dueDate) : null,
          recipients: createdBill.recipients,
        });
      } catch (notifError) {
        console.error("Lỗi tạo thông báo hóa đơn mới:", notifError);
      }
    }

    return NextResponse.json(
      {
        id: createdBill.id,
        createdAt: createdBill.createdAt,
        dueDate: createdBill.dueDate,
        title: createdBill.title,
        amount: createdBill.amount,
        grandTotal: createdBill.grandTotal,
        itemCount: createdBill.itemCount,
        groupId: createdBill.groupId,
        linkedUsersCount: createdBill.linkedUsersCount,
        notifiedUsersCount,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi lưu hóa đơn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi lưu hóa đơn." },
      { status: 500 }
    );
  }
}