import { prisma } from "@/lib/prisma";

const REMINDER_LEAD_MS = 60 * 60 * 1000; // Nhắc trước hạn 1 tiếng
const OVERDUE_LOOKBACK_MS = 24 * 60 * 60 * 1000; // Chỉ quét lùi tối đa 24h tránh spam bill cũ
const MIN_BILL_AGE_MS = 5 * 60 * 1000; // Tránh nhắc trùng ngay sau khi vừa tạo bill sát hạn

export interface BillCreatedRecipient {
  userId: string;
  totalOwed: number;
}

export interface CreateBillCreatedInput {
  billId: number;
  title: string;
  groupId: number | null;
  groupName: string | null;
  creatorName: string;
  dueDate: Date | null;
  recipients: BillCreatedRecipient[];
}

function formatVND(amount: number): string {
  return `₫${Math.round(amount).toLocaleString("vi-VN")}`;
}

export function formatDueDateTimeVN(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour12: false,
  }).format(date);
}

/**
 * Tạo thông báo BILL_CREATED cho từng thành viên cần chuyển tiền (khác người tạo, nợ > 0).
 * Gom theo userId nếu trùng và bỏ qua bản ghi trùng nhờ @@unique([user_id, bill_id, type]).
 */
export async function createBillCreatedNotifications(
  input: CreateBillCreatedInput
): Promise<number> {
  if (input.recipients.length === 0) return 0;

  const totalByUser = new Map<string, number>();
  for (const recipient of input.recipients) {
    const owed = Math.max(0, Math.round(recipient.totalOwed));
    if (!recipient.userId || owed <= 0) continue;
    totalByUser.set(
      recipient.userId,
      (totalByUser.get(recipient.userId) ?? 0) + owed
    );
  }

  if (totalByUser.size === 0) return 0;

  const cleanBillTitle = (input.title || "Hóa đơn chia tiền").trim();
  const groupSuffix = input.groupName ? ` trong nhóm ${input.groupName}` : "";
  const dueSuffix = input.dueDate
    ? ` Hạn chuyển: ${formatDueDateTimeVN(input.dueDate)}.`
    : "";

  const rows = Array.from(totalByUser.entries()).map(([userId, amount]) => ({
    user_id: userId,
    bill_id: input.billId,
    group_id: input.groupId,
    type: "BILL_CREATED" as const,
    title: `Hóa đơn mới: ${cleanBillTitle}`.slice(0, 150),
    message: `${input.creatorName} đã chia hóa đơn${groupSuffix}. Phần của bạn: ${formatVND(
      amount
    )}.${dueSuffix}`.slice(0, 500),
    amount,
    due_date: input.dueDate,
    is_read: false,
  }));

  const result = await prisma.notification.createMany({
    data: rows,
    skipDuplicates: true,
  });

  return result.count;
}

/**
 * Tạo thông báo BILL_DUE_REMINDER cho các khoản chưa thanh toán sắp đến hạn trong 1 tiếng
 * (hoặc vừa quá hạn tối đa 24h nếu người dùng chưa kịp mở ứng dụng).
 * Truyền targetUserId để kiểm tra nhẹ cho riêng 1 user khi polling.
 */
export async function dispatchDueBillReminders(
  targetUserId?: string,
  now = new Date()
): Promise<number> {
  const oneHourFromNow = new Date(now.getTime() + REMINDER_LEAD_MS);
  const lookbackStart = new Date(now.getTime() - OVERDUE_LOOKBACK_MS);
  const minCreatedBefore = new Date(now.getTime() - MIN_BILL_AGE_MS);

  const candidates = await prisma.billParticipant.findMany({
    where: {
      ...(targetUserId ? { user_id: targetUserId } : { user_id: { not: null } }),
      is_paid: false,
      total_owed: { gt: 0 },
      bill: {
        due_date: {
          not: null,
          lte: oneHourFromNow,
          gte: lookbackStart,
        },
        created_at: {
          lte: minCreatedBefore,
        },
      },
    },
    select: {
      user_id: true,
      total_owed: true,
      bill: {
        select: {
          id: true,
          title: true,
          created_by: true,
          group_id: true,
          due_date: true,
          group: { select: { name: true } },
          notifications: {
            where: {
              type: "BILL_DUE_REMINDER",
              ...(targetUserId ? { user_id: targetUserId } : {}),
            },
            select: { user_id: true },
          },
        },
      },
    },
    take: 200,
  });

  const grouped = new Map<
    string,
    {
      userId: string;
      billId: number;
      billTitle: string;
      groupId: number | null;
      groupName: string | null;
      dueDate: Date;
      totalOwed: number;
    }
  >();

  for (const row of candidates) {
    const userId = row.user_id;
    const dueDate = row.bill.due_date;
    if (!userId || !dueDate) continue;
    if (userId === row.bill.created_by) continue;

    const alreadySent = row.bill.notifications.some((n) => n.user_id === userId);
    if (alreadySent) continue;

    const key = `${userId}:${row.bill.id}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.totalOwed += row.total_owed;
      continue;
    }

    grouped.set(key, {
      userId,
      billId: row.bill.id,
      billTitle: (row.bill.title || "Hóa đơn chia tiền").trim(),
      groupId: row.bill.group_id,
      groupName: row.bill.group?.name ?? null,
      dueDate,
      totalOwed: row.total_owed,
    });
  }

  if (grouped.size === 0) return 0;

  const rows = Array.from(grouped.values()).map((item) => {
    const groupSuffix = item.groupName ? ` (nhóm ${item.groupName})` : "";
    const diffMs = item.dueDate.getTime() - now.getTime();
    const isOverdue = diffMs <= 0;
    const formattedDue = formatDueDateTimeVN(item.dueDate);

    if (isOverdue) {
      return {
        user_id: item.userId,
        bill_id: item.billId,
        group_id: item.groupId,
        type: "BILL_DUE_REMINDER" as const,
        title: `Quá hạn: ${item.billTitle}`.slice(0, 150),
        message: `Đã quá hạn chuyển ${formatVND(
          item.totalOwed
        )}${groupSuffix} (hạn ${formattedDue}). Vui lòng kiểm tra và thanh toán.`.slice(
          0,
          500
        ),
        amount: item.totalOwed,
        due_date: item.dueDate,
        is_read: false,
      };
    }

    const minsLeft = Math.max(1, Math.round(diffMs / 60000));
    return {
      user_id: item.userId,
      bill_id: item.billId,
      group_id: item.groupId,
      type: "BILL_DUE_REMINDER" as const,
      title: `Sắp đến hạn: ${item.billTitle}`.slice(0, 150),
      message: `Còn khoảng ${minsLeft} phút nữa đến hạn chuyển ${formatVND(
        item.totalOwed
      )}${groupSuffix} (hạn ${formattedDue}).`.slice(0, 500),
      amount: item.totalOwed,
      due_date: item.dueDate,
      is_read: false,
    };
  });

  const result = await prisma.notification.createMany({
    data: rows,
    skipDuplicates: true,
  });

  return result.count;
}