import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
  name: string;
  finalTotal?: number;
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
        participants: {
          select: {
            user_id: true,
            total_owed: true,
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
        (p) => p.user_id === currentUserId && p.total_owed > 0
      );
      const amount = myPart ? myPart.total_owed : bill.grand_total;

      return {
        id: String(bill.id),
        createdAt: bill.created_at.toISOString(),
        title: bill.title || "Hóa đơn chia tiền",
        amount,
        grandTotal: bill.grand_total,
        itemCount: bill._count.items,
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
    const myName = (session.user.ten || session.user.name || "")
      .trim()
      .toLowerCase();

    const body = await req.json();
    const title = String(body.title ?? "Hóa đơn chia tiền")
      .trim()
      .slice(0, 150);
    const itemsSum = Math.max(0, Math.round(Number(body.itemsSum ?? 0)));
    const grandTotal = Math.round(Number(body.grandTotal ?? 0));
    const groupId =
      body.groupId !== undefined && body.groupId !== null
        ? Number(body.groupId)
        : null;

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

    if (!Number.isFinite(grandTotal) || grandTotal <= 0) {
      return NextResponse.json(
        { error: "Tổng tiền hóa đơn không hợp lệ." },
        { status: 400 }
      );
    }

    const createdBill = await prisma.$transaction(async (tx) => {
      // 1. Tạo bản ghi Bill
      const bill = await tx.bill.create({
        data: {
          title: title || "Hóa đơn chia tiền",
          items_sum: itemsSum || grandTotal,
          grand_total: grandTotal,
          created_by: currentUserId,
          group_id:
            groupId !== null && Number.isInteger(groupId) ? groupId : null,
        },
      });

      // 2. Tạo các BillItem và lưu map clientId -> dbId
      const itemIdMap = new Map<string, { dbId: number; totalPrice: number }>();
      for (const item of incomingItems) {
        const totalPrice = Math.max(0, Math.round(Number(item.totalPrice) || 0));
        const createdItem = await tx.billItem.create({
          data: {
            bill_id: bill.id,
            name: String(item.name || "Món hàng").trim().slice(0, 200),
            quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
            unit_price: Math.max(0, Math.round(Number(item.unitPrice) || 0)),
            original_price:
              item.originalPrice !== null && item.originalPrice !== undefined
                ? Math.round(Number(item.originalPrice))
                : null,
            total_price: totalPrice,
          },
        });
        itemIdMap.set(item.id, { dbId: createdItem.id, totalPrice });
      }

      // 3. Tạo các BillParticipant và liên kết user_id nếu khớp tài khoản đang đăng nhập
      const participantIdMap = new Map<string, number>();
      let myOwedAmount = 0;

      for (const person of incomingParticipants) {
        const cleanName = String(person.name || "Thành viên")
          .trim()
          .slice(0, 100);
        const totalOwed = Math.max(0, Math.round(Number(person.finalTotal) || 0));

        const isCurrentUser =
          person.id === currentUserId ||
          Boolean(
            myName &&
              (cleanName.toLowerCase() === myName ||
                myName.includes(cleanName.toLowerCase()))
          );

        const createdParticipant = await tx.billParticipant.create({
          data: {
            bill_id: bill.id,
            user_id: isCurrentUser ? currentUserId : null,
            name: cleanName,
            total_owed: totalOwed,
            is_paid: false,
          },
        });

        participantIdMap.set(person.id, createdParticipant.id);
        if (isCurrentUser && totalOwed > 0) {
          myOwedAmount = totalOwed;
        }
      }

      // 4. Tạo các BillItemShare (chi tiết ai dùng món nào, bao nhiêu phần)
      const shareRows: Array<{
        bill_item_id: number;
        participant_id: number;
        portion: number;
        share_amount: number;
      }> = [];

      for (const [clientItemId, itemInfo] of itemIdMap.entries()) {
        const row = assignments[clientItemId];
        if (!row) continue;

        const entries = Object.entries(row).filter(
          ([clientMemberId, portion]) =>
            participantIdMap.has(clientMemberId) && Number(portion) > 0
        );

        const totalPortions = entries.reduce(
          (sum, [, portion]) => sum + Number(portion),
          0
        );
        if (totalPortions <= 0) continue;

        for (const [clientMemberId, rawPortion] of entries) {
          const portion = Number(rawPortion);
          const dbParticipantId = participantIdMap.get(clientMemberId)!;
          shareRows.push({
            bill_item_id: itemInfo.dbId,
            participant_id: dbParticipantId,
            portion,
            share_amount: Math.round(
              (itemInfo.totalPrice * portion) / totalPortions
            ),
          });
        }
      }

      if (shareRows.length > 0) {
        await tx.billItemShare.createMany({ data: shareRows });
      }

      return {
        id: String(bill.id),
        createdAt: bill.created_at.toISOString(),
        title: bill.title || "Hóa đơn chia tiền",
        amount: myOwedAmount > 0 ? myOwedAmount : bill.grand_total,
        grandTotal: bill.grand_total,
        itemCount: incomingItems.length,
      };
    });

    return NextResponse.json(createdBill, { status: 201 });
  } catch (error) {
    console.error("Lỗi lưu hóa đơn:", error);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi lưu hóa đơn." },
      { status: 500 }
    );
  }
}