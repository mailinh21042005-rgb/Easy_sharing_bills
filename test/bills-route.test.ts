import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  groupMemberFindUnique: vi.fn(),
  groupMemberFindMany: vi.fn(),
  billFindMany: vi.fn(),
  billCreate: vi.fn(),
  billItemCreate: vi.fn(),
  billParticipantCreate: vi.fn(),
  billItemShareCreateMany: vi.fn(),
  createBillCreatedNotifications: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: mocks.getSession,
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    groupMember: {
      findUnique: mocks.groupMemberFindUnique,
      findMany: mocks.groupMemberFindMany,
    },
    bill: {
      findMany: mocks.billFindMany,
    },
    $transaction: mocks.transaction,
  },
}));

vi.mock("@/lib/bill-notifications", () => ({
  createBillCreatedNotifications: mocks.createBillCreatedNotifications,
}));

import { GET, POST } from "../app/api/bills/route";

function createPostRequest(body: unknown) {
  return new Request("http://localhost/api/bills", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("/api/bills", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-20T05:00:00.000Z")); // 12:00 trưa 20/12/2026 giờ VN
    mocks.transaction.mockImplementation(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          bill: { create: mocks.billCreate },
          billItem: { create: mocks.billItemCreate },
          billParticipant: { create: mocks.billParticipantCreate },
          billItemShare: { createMany: mocks.billItemShareCreateMany },
        })
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("trả về 401 nếu chưa đăng nhập khi POST", async () => {
    mocks.getSession.mockResolvedValue(null);

    const res = await POST(
      createPostRequest({ title: "Ăn trưa", grandTotal: 100000 })
    );
    const data = await res.json();

    expect(res.status).toBe(401);
    expect(data.error).toBe("Bạn chưa đăng nhập.");
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.createBillCreatedNotifications).not.toHaveBeenCalled();
  });

  it("trả về 400 nếu dueDate không hợp lệ (VD: 2026-02-30)", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1" } });

    const res = await POST(
      createPostRequest({
        title: "Ăn trưa",
        grandTotal: 100000,
        dueDate: "2026-02-30",
      })
    );
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toBe("Ngày hạn chuyển tiền không hợp lệ.");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("trả về 400 nếu dueDate là ngày trong quá khứ theo giờ Việt Nam (kể cả khi qua nửa đêm VN)", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1" } });

    const resYesterday = await POST(
      createPostRequest({
        title: "Ăn trưa",
        grandTotal: 100000,
        dueDate: "2026-12-19",
      })
    );
    const dataYesterday = await resYesterday.json();

    expect(resYesterday.status).toBe(400);
    expect(dataYesterday.error).toBe(
      "Hạn chuyển tiền không được là ngày trong quá khứ."
    );

    // 17:30 UTC ngày 20/12 = 00:30 sáng ngày 21/12 giờ VN -> 20/12 đã là quá khứ
    vi.setSystemTime(new Date("2026-12-20T17:30:00.000Z"));
    const resMidnightVN = await POST(
      createPostRequest({
        title: "Ăn trưa",
        grandTotal: 100000,
        dueDate: "2026-12-20",
      })
    );

    expect(resMidnightVN.status).toBe(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("cho phép đặt dueDate là hôm nay theo giờ Việt Nam", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", ten: "Lam" } });
    const expectedDueDate = new Date("2026-12-20T23:59:59+07:00");

    mocks.billCreate.mockResolvedValue({
      id: 104,
      title: "Trà sữa",
      grand_total: 50000,
      group_id: null,
      due_date: expectedDueDate,
      created_at: new Date("2026-12-20T05:00:00.000Z"),
    });

    const res = await POST(
      createPostRequest({
        title: "Trà sữa",
        grandTotal: 50000,
        dueDate: "2026-12-20",
      })
    );
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.dueDate).toBe(expectedDueDate.toISOString());
    expect(data.notifiedUsersCount).toBe(0);
    expect(mocks.createBillCreatedNotifications).not.toHaveBeenCalled();
  });

  it("trả về 403 nếu người gửi không phải thành viên của nhóm", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1" } });
    mocks.groupMemberFindUnique.mockResolvedValue(null);

    const res = await POST(
      createPostRequest({
        title: "Lẩu cuối tuần",
        grandTotal: 270000,
        groupId: 7,
      })
    );
    const data = await res.json();

    expect(res.status).toBe(403);
    expect(data.error).toBe("Bạn không phải thành viên của nhóm này.");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("lưu bill nhóm: liên kết đúng user_id, tính lại tiền và chỉ gửi thông báo cho thành viên khác (không tự gửi cho người tạo)", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", ten: "Lam" } });
    mocks.groupMemberFindUnique.mockResolvedValue({
      user_id: "u1",
      group: { name: "Ăn lẩu" },
    });
    mocks.groupMemberFindMany.mockResolvedValue([
      { user_id: "u1" },
      { user_id: "u2" },
    ]);
    mocks.createBillCreatedNotifications.mockResolvedValue(1);

    const expectedDueDate = new Date("2026-12-25T23:59:59+07:00");
    const createdAt = new Date("2026-12-20T12:00:00.000Z");

    mocks.billCreate.mockResolvedValue({
      id: 101,
      title: "Lẩu Thái (+1 món)",
      grand_total: 270000,
      group_id: 7,
      due_date: expectedDueDate,
      created_at: createdAt,
    });

    let itemSeq = 1;
    mocks.billItemCreate.mockImplementation(async () => ({ id: itemSeq++ }));

    let participantSeq = 10;
    mocks.billParticipantCreate.mockImplementation(async () => ({
      id: participantSeq++,
    }));

    mocks.billItemShareCreateMany.mockResolvedValue({ count: 4 });

    const res = await POST(
      createPostRequest({
        title: "Lẩu Thái (+1 món)",
        itemsSum: 300000,
        grandTotal: 270000, // Giảm 10% -> tỷ lệ 0.9
        groupId: 7,
        dueDate: "2026-12-25",
        items: [
          {
            id: "item-1",
            name: "Lẩu Thái",
            quantity: 1,
            unitPrice: 200000,
            totalPrice: 200000,
          },
          {
            id: "item-2",
            name: "Nước ngọt",
            quantity: 2,
            unitPrice: 50000,
            totalPrice: 100000,
          },
        ],
        participants: [
          { id: "u1", userId: "u1", name: "Lam", finalTotal: 1 },
          { id: "u2", userId: "u2", name: "Minh", finalTotal: 1 },
          { id: "guest-1", userId: null, name: "Khách", finalTotal: 1 },
          { id: "fake-1", userId: "u999", name: "Người ngoài", finalTotal: 1 },
        ],
        assignments: {
          "item-1": { u1: 1, u2: 1 }, // Raw: u1=100k, u2=100k
          "item-2": { u2: 1, "guest-1": 1 }, // Raw: u2=50k, guest-1=50k
        },
      })
    );

    const data = await res.json();

    expect(res.status).toBe(201);
    expect(mocks.billCreate).toHaveBeenCalledWith({
      data: {
        title: "Lẩu Thái (+1 món)",
        items_sum: 300000,
        grand_total: 270000,
        created_by: "u1",
        group_id: 7,
        due_date: expectedDueDate,
      },
    });

    // Chỉ u1 và u2 được gắn user_id; khách và u999 ngoài nhóm bị gán null
    expect(mocks.billParticipantCreate).toHaveBeenCalledTimes(4);
    expect(mocks.billParticipantCreate).toHaveBeenNthCalledWith(1, {
      data: {
        bill_id: 101,
        user_id: "u1",
        name: "Lam",
        total_owed: 90000,
        is_paid: false,
      },
    });
    expect(mocks.billParticipantCreate).toHaveBeenNthCalledWith(2, {
      data: {
        bill_id: 101,
        user_id: "u2",
        name: "Minh",
        total_owed: 135000,
        is_paid: false,
      },
    });
    expect(mocks.billParticipantCreate).toHaveBeenNthCalledWith(3, {
      data: {
        bill_id: 101,
        user_id: null,
        name: "Khách",
        total_owed: 45000,
        is_paid: false,
      },
    });
    expect(mocks.billParticipantCreate).toHaveBeenNthCalledWith(4, {
      data: {
        bill_id: 101,
        user_id: null,
        name: "Người ngoài",
        total_owed: 0,
        is_paid: false,
      },
    });

    expect(mocks.billItemShareCreateMany).toHaveBeenCalledWith({
      data: [
        { bill_item_id: 1, participant_id: 10, portion: 1, share_amount: 100000 },
        { bill_item_id: 1, participant_id: 11, portion: 1, share_amount: 100000 },
        { bill_item_id: 2, participant_id: 11, portion: 1, share_amount: 50000 },
        { bill_item_id: 2, participant_id: 12, portion: 1, share_amount: 50000 },
      ],
    });

    // Kiểm tra chỉ gửi thông báo cho u2, KHÔNG tự gửi cho người tạo u1
    expect(mocks.createBillCreatedNotifications).toHaveBeenCalledTimes(1);
    expect(mocks.createBillCreatedNotifications).toHaveBeenCalledWith({
      billId: 101,
      title: "Lẩu Thái (+1 món)",
      groupId: 7,
      groupName: "Ăn lẩu",
      creatorName: "Lam",
      dueDate: expectedDueDate,
      recipients: [{ userId: "u2", totalOwed: 135000 }],
    });

    expect(data).toEqual({
      id: "101",
      createdAt: "2026-12-20T12:00:00.000Z",
      dueDate: "2026-12-25T16:59:59.000Z",
      title: "Lẩu Thái (+1 món)",
      amount: 90000,
      grandTotal: 270000,
      itemCount: 2,
      groupId: 7,
      linkedUsersCount: 2,
      notifiedUsersCount: 1,
    });
  });

  it("không tự gửi thông báo BILL_CREATED khi người tạo tự chia hóa đơn cho chính mình", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", ten: "Lam" } });
    mocks.billCreate.mockResolvedValue({
      id: 105,
      title: "Cà phê sáng",
      grand_total: 50000,
      group_id: null,
      due_date: null,
      created_at: new Date("2026-12-20T05:00:00.000Z"),
    });
    mocks.billItemCreate.mockResolvedValue({ id: 40 });
    mocks.billParticipantCreate.mockResolvedValue({ id: 50 });
    mocks.billItemShareCreateMany.mockResolvedValue({ count: 1 });

    const res = await POST(
      createPostRequest({
        title: "Cà phê sáng",
        itemsSum: 50000,
        grandTotal: 50000,
        groupId: null,
        dueDate: null,
        items: [
          {
            id: "item-1",
            name: "Cà phê đen",
            quantity: 1,
            unitPrice: 50000,
            totalPrice: 50000,
          },
        ],
        participants: [{ id: "u1", userId: "u1", name: "Lam" }],
        assignments: {
          "item-1": { u1: 1 },
        },
      })
    );

    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.amount).toBe(50000);
    expect(data.linkedUsersCount).toBe(1);
    expect(data.notifiedUsersCount).toBe(0);
    expect(mocks.createBillCreatedNotifications).not.toHaveBeenCalled();
  });

  it("khi chia lẻ (không chọn nhóm) chỉ gắn user_id cho người tạo và trả amount = 0 nếu không chịu tiền", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u1", ten: "Lam" } });
    mocks.billCreate.mockResolvedValue({
      id: 102,
      title: "Cà phê",
      grand_total: 60000,
      group_id: null,
      due_date: null,
      created_at: new Date("2026-12-20T12:00:00.000Z"),
    });
    mocks.billItemCreate.mockResolvedValue({ id: 20 });
    mocks.billParticipantCreate
      .mockResolvedValueOnce({ id: 30 })
      .mockResolvedValueOnce({ id: 31 });
    mocks.billItemShareCreateMany.mockResolvedValue({ count: 1 });

    const res = await POST(
      createPostRequest({
        title: "Cà phê",
        itemsSum: 60000,
        grandTotal: 60000,
        groupId: null,
        dueDate: null,
        items: [
          {
            id: "item-1",
            name: "Cà phê sữa",
            quantity: 1,
            unitPrice: 60000,
            totalPrice: 60000,
          },
        ],
        participants: [
          { id: "u1", userId: "u1", name: "Lam" },
          { id: "p2", userId: "u2", name: "Bạn ngoài" },
        ],
        assignments: {
          "item-1": { p2: 1 },
        },
      })
    );

    const data = await res.json();

    expect(res.status).toBe(201);
    expect(mocks.billParticipantCreate).toHaveBeenNthCalledWith(2, {
      data: {
        bill_id: 102,
        user_id: null,
        name: "Bạn ngoài",
        total_owed: 60000,
        is_paid: false,
      },
    });
    expect(data.linkedUsersCount).toBe(1);
    expect(data.amount).toBe(0);
    expect(data.dueDate).toBeNull();
    expect(data.notifiedUsersCount).toBe(0);
    expect(mocks.createBillCreatedNotifications).not.toHaveBeenCalled();
  });

  it("GET trả đúng số tiền riêng, nhóm và hạn trả theo góc nhìn từng thành viên", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "u2" } });
    mocks.billFindMany.mockResolvedValue([
      {
        id: 101,
        title: "Lẩu Thái",
        grand_total: 270000,
        group_id: 7,
        due_date: new Date("2026-12-25T16:59:59.000Z"),
        created_at: new Date("2026-12-20T12:00:00.000Z"),
        group: { name: "Ăn lẩu" },
        participants: [
          { user_id: "u1", total_owed: 90000, is_paid: true },
          { user_id: "u2", total_owed: 135000, is_paid: false },
        ],
        _count: { items: 2 },
      },
      {
        id: 103,
        title: "Hóa đơn trả hộ",
        grand_total: 50000,
        group_id: null,
        due_date: null,
        created_at: new Date("2026-12-20T10:00:00.000Z"),
        group: null,
        participants: [{ user_id: "u3", total_owed: 50000, is_paid: false }],
        _count: { items: 1 },
      },
    ]);

    const res = await GET(new Request("http://localhost/api/bills"));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data).toEqual([
      {
        id: "101",
        createdAt: "2026-12-20T12:00:00.000Z",
        dueDate: "2026-12-25T16:59:59.000Z",
        title: "Lẩu Thái",
        amount: 135000,
        grandTotal: 270000,
        itemCount: 2,
        groupId: 7,
        groupName: "Ăn lẩu",
        isPaid: false,
      },
      {
        id: "103",
        createdAt: "2026-12-20T10:00:00.000Z",
        dueDate: null,
        title: "Hóa đơn trả hộ",
        amount: 0,
        grandTotal: 50000,
        itemCount: 1,
        groupId: null,
        groupName: null,
        isPaid: false,
      },
    ]);
  });
});