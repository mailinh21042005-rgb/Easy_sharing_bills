import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, getSessionMock, revalidatePathMock } = vi.hoisted(
  () => ({
    prismaMock: {
      user: {
        findUnique: vi.fn(),
        count: vi.fn(),
        update: vi.fn(),
      },
      session: {
        deleteMany: vi.fn(),
      },
      $transaction: vi.fn(),
    },
    getSessionMock: vi.fn(),
    revalidatePathMock: vi.fn(),
  }),
);

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

import { setUserActive } from "@/app/admin/users/actions";

const admin = {
  id: "admin-01",
  is_active: true,
  role: { role_name: "Admin" },
};

const user = {
  id: "user-01",
  is_active: true,
  role: { role_name: "User" },
};

describe("Admin - Quản lý tài khoản", () => {
  const txMock = {
    user: {
      findUnique: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    session: {
      deleteMany: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();

    getSessionMock.mockResolvedValue({
      user: { id: "admin-01" },
    });

    prismaMock.user.findUnique.mockResolvedValue(admin);

    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof txMock) => Promise<void>) => {
        return callback(txMock);
      },
    );

    txMock.user.findUnique.mockResolvedValue(user);
    txMock.user.count.mockResolvedValue(2);
    txMock.user.update.mockResolvedValue({
      ...user,
      is_active: false,
    });
  });

  it("AD_USER_01 - Admin vô hiệu hóa tài khoản User", async () => {
    const result = await setUserActive("user-01", false);

    expect(result.success).toBe(true);
    expect(txMock.user.update).toHaveBeenCalledWith({
      where: { id: "user-01" },
      data: { is_active: false },
    });
    expect(txMock.session.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-01" },
    });
  });

  it("AD_USER_02 - Admin kích hoạt lại tài khoản User", async () => {
    txMock.user.findUnique.mockResolvedValue({
      ...user,
      is_active: false,
    });

    const result = await setUserActive("user-01", true);

    expect(result.success).toBe(true);
    expect(txMock.user.update).toHaveBeenCalledWith({
      where: { id: "user-01" },
      data: { is_active: true },
    });
  });

  it("AD_USER_03 - Admin không thể vô hiệu hóa tài khoản của chính mình", async () => {
    const result = await setUserActive("admin-01", false);

    expect(result.success).toBe(false);
    expect(result.message).toContain("chính mình");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("AD_USER_04 - Không thể vô hiệu hóa Admin cuối cùng", async () => {
    txMock.user.findUnique.mockResolvedValue({
      id: "admin-02",
      is_active: true,
      role: { role_name: "Admin" },
    });

    txMock.user.count.mockResolvedValue(1);

    const result = await setUserActive("admin-02", false);

    expect(result.success).toBe(false);
    expect(result.message).toContain("Admin cuối cùng");
    expect(txMock.user.update).not.toHaveBeenCalled();
  });

  it("AD_USER_05 - User không có quyền vô hiệu hóa tài khoản", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "user-02",
      is_active: true,
      role: { role_name: "User" },
    });

    const result = await setUserActive("user-01", false);

    expect(result.success).toBe(false);
    expect(result.message).toContain("không có quyền");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("AD_USER_06 - Không thể vô hiệu hóa tài khoản không tồn tại", async () => {
    txMock.user.findUnique.mockResolvedValue(null);

    const result = await setUserActive("unknown-user", false);

    expect(result.success).toBe(false);
    expect(result.message).toContain("Không tìm thấy tài khoản");
  });

  it("AD_USER_07 - Không có phiên đăng nhập thì từ chối thao tác", async () => {
    getSessionMock.mockResolvedValue(null);

    const result = await setUserActive("user-01", false);

    expect(result.success).toBe(false);
    expect(result.message).toContain("Phiên đăng nhập");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("AD_USER_08 - Vô hiệu hóa tài khoản không xóa dữ liệu User", async () => {
    const result = await setUserActive("user-01", false);

    expect(result.success).toBe(true);

    // Chỉ cập nhật trạng thái, không xóa tài khoản.
    expect(txMock.user.update).toHaveBeenCalledTimes(1);
    expect(txMock.user.update).toHaveBeenCalledWith({
      where: { id: "user-01" },
      data: { is_active: false },
    });
  });
});