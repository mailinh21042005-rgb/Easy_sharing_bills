import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  billParticipantFindMany: vi.fn(),
  notificationCreateMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    billParticipant: {
      findMany: mocks.billParticipantFindMany,
    },
    notification: {
      createMany: mocks.notificationCreateMany,
    },
  },
}));

import {
  createBillCreatedNotifications,
  dispatchDueBillReminders,
  formatDueDateTimeVN,
} from "../lib/bill-notifications";

describe("bill-notifications", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("formatDueDateTimeVN", () => {
    it("chuyển đổi đúng sang múi giờ Việt Nam (Asia/Ho_Chi_Minh)", () => {
      // 16:59:59 UTC ngày 25/12/2026 = 23:59:59 giờ VN
      const result = formatDueDateTimeVN(new Date("2026-12-25T16:59:59.000Z"));
      expect(result).toMatch(/23:59.*25\/12\/2026|25\/12\/2026.*23:59/);
    });
  });

  describe("createBillCreatedNotifications", () => {
    it("trả về 0 và không gọi DB nếu không có người nhận hợp lệ (hoặc tiền <= 0)", async () => {
      const emptyCount = await createBillCreatedNotifications({
        billId: 101,
        title: "Cà phê",
        groupId: 7,
        groupName: "Ăn lẩu",
        creatorName: "Lam",
        dueDate: null,
        recipients: [],
      });

      const zeroOwedCount = await createBillCreatedNotifications({
        billId: 101,
        title: "Cà phê",
        groupId: 7,
        groupName: "Ăn lẩu",
        creatorName: "Lam",
        dueDate: null,
        recipients: [
          { userId: "u2", totalOwed: 0 },
          { userId: "u3", totalOwed: -10000 },
          { userId: "", totalOwed: 50000 },
        ],
      });

      expect(emptyCount).toBe(0);
      expect(zeroOwedCount).toBe(0);
      expect(mocks.notificationCreateMany).not.toHaveBeenCalled();
    });

    it("gom tổng tiền khi trùng userId, định dạng hạn theo giờ VN và bật skipDuplicates", async () => {
      mocks.notificationCreateMany.mockResolvedValue({ count: 1 });
      const dueDate = new Date("2026-12-25T16:59:59.000Z");

      const created = await createBillCreatedNotifications({
        billId: 101,
        title: "Lẩu Thái",
        groupId: 7,
        groupName: "Ăn lẩu",
        creatorName: "Lam",
        dueDate,
        recipients: [
          { userId: "u2", totalOwed: 50000 },
          { userId: "u2", totalOwed: 40000 },
          { userId: "u3", totalOwed: 0 },
          { userId: "", totalOwed: 15000 },
        ],
      });

      expect(created).toBe(1);
      expect(mocks.notificationCreateMany).toHaveBeenCalledWith({
        data: [
          {
            user_id: "u2",
            bill_id: 101,
            group_id: 7,
            type: "BILL_CREATED",
            title: "Hóa đơn mới: Lẩu Thái",
            message: `Lam đã chia hóa đơn trong nhóm Ăn lẩu. Phần của bạn: ₫90.000. Hạn chuyển: ${formatDueDateTimeVN(dueDate)}.`,
            amount: 90000,
            due_date: dueDate,
            is_read: false,
          },
        ],
        skipDuplicates: true,
      });
    });
  });

  describe("dispatchDueBillReminders", () => {
    it("lọc đúng khung thời gian (trước 1h, lùi 24h, bill cũ >= 5 phút) và tạo nhắc sắp đến hạn", async () => {
      const now = new Date("2026-12-25T16:30:00.000Z"); // 23:30 25/12/2026 giờ VN
      const dueDate = new Date("2026-12-25T16:59:59.000Z"); // còn ~30 phút

      mocks.billParticipantFindMany.mockResolvedValue([
        // u2 có 2 dòng trong cùng bill -> phải cộng dồn thành 135.000
        {
          user_id: "u2",
          total_owed: 100000,
          bill: {
            id: 101,
            title: "Lẩu Thái",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [],
          },
        },
        {
          user_id: "u2",
          total_owed: 35000,
          bill: {
            id: 101,
            title: "Lẩu Thái",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [],
          },
        },
        // u1 là người tạo bill -> bỏ qua
        {
          user_id: "u1",
          total_owed: 50000,
          bill: {
            id: 101,
            title: "Lẩu Thái",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [],
          },
        },
        // u3 đã được nhắc BILL_DUE_REMINDER -> bỏ qua
        {
          user_id: "u3",
          total_owed: 60000,
          bill: {
            id: 101,
            title: "Lẩu Thái",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [{ user_id: "u3" }],
          },
        },
      ]);

      mocks.notificationCreateMany.mockResolvedValue({ count: 1 });

      const count = await dispatchDueBillReminders("u2", now);

      expect(count).toBe(1);
      expect(mocks.billParticipantFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            user_id: "u2",
            is_paid: false,
            total_owed: { gt: 0 },
            bill: {
              due_date: {
                not: null,
                lte: new Date(now.getTime() + 60 * 60 * 1000),
                gte: new Date(now.getTime() - 24 * 60 * 60 * 1000),
              },
              created_at: {
                lte: new Date(now.getTime() - 5 * 60 * 1000),
              },
            },
          },
          take: 200,
        })
      );

      expect(mocks.notificationCreateMany).toHaveBeenCalledWith({
        data: [
          {
            user_id: "u2",
            bill_id: 101,
            group_id: 7,
            type: "BILL_DUE_REMINDER",
            title: "Sắp đến hạn: Lẩu Thái",
            message: `Còn khoảng 30 phút nữa đến hạn chuyển ₫135.000 (nhóm Ăn lẩu) (hạn ${formatDueDateTimeVN(dueDate)}).`,
            amount: 135000,
            due_date: dueDate,
            is_read: false,
          },
        ],
        skipDuplicates: true,
      });
    });

    it("tạo thông báo quá hạn khi due_date <= now và quét toàn bộ user nếu không truyền targetUserId", async () => {
      const now = new Date("2026-12-25T18:00:00.000Z"); // 01:00 26/12/2026 giờ VN
      const dueDate = new Date("2026-12-25T16:59:59.000Z"); // đã quá hạn ~1h

      mocks.billParticipantFindMany.mockResolvedValue([
        {
          user_id: "u2",
          total_owed: 90000,
          bill: {
            id: 102,
            title: "Tiền lẩu",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [],
          },
        },
      ]);
      mocks.notificationCreateMany.mockResolvedValue({ count: 1 });

      const count = await dispatchDueBillReminders(undefined, now);

      expect(count).toBe(1);
      expect(mocks.billParticipantFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            user_id: { not: null },
          }),
        })
      );
      expect(mocks.notificationCreateMany).toHaveBeenCalledWith({
        data: [
          {
            user_id: "u2",
            bill_id: 102,
            group_id: 7,
            type: "BILL_DUE_REMINDER",
            title: "Quá hạn: Tiền lẩu",
            message: `Đã quá hạn chuyển ₫90.000 (nhóm Ăn lẩu) (hạn ${formatDueDateTimeVN(dueDate)}). Vui lòng kiểm tra và thanh toán.`,
            amount: 90000,
            due_date: dueDate,
            is_read: false,
          },
        ],
        skipDuplicates: true,
      });
    });

    it("trả về 0 và không gọi createMany nếu tất cả ứng viên đều đã nhận nhắc hoặc là người tạo bill", async () => {
      const now = new Date("2026-12-25T16:30:00.000Z");
      const dueDate = new Date("2026-12-25T16:59:59.000Z");

      mocks.billParticipantFindMany.mockResolvedValue([
        {
          user_id: "u1",
          total_owed: 50000,
          bill: {
            id: 101,
            title: "Lẩu Thái",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [],
          },
        },
        {
          user_id: "u2",
          total_owed: 90000,
          bill: {
            id: 101,
            title: "Lẩu Thái",
            created_by: "u1",
            group_id: 7,
            due_date: dueDate,
            group: { name: "Ăn lẩu" },
            notifications: [{ user_id: "u2" }],
          },
        },
      ]);

      const count = await dispatchDueBillReminders(undefined, now);

      expect(count).toBe(0);
      expect(mocks.notificationCreateMany).not.toHaveBeenCalled();
    });
  });
});
