import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    group: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

import AdminGroupsPage from "@/app/admin/groups/page";

describe("Admin - Xem danh sách nhóm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("AD_GROUP_01 - Admin có thể xem danh sách nhóm", async () => {
    prismaMock.group.findMany.mockResolvedValue([
      {
        id: "group-01",
        name: "Nhóm du lịch",
        created_at: new Date("2026-12-20"),
        creator: {
          hodem: "Nguyen",
          tenlot: "",
          ten: "Linh",
          username: "linhnguyen",
        },
        _count: {
          members: 4,
          bills: 3,
          messages: 10,
        },
      },
    ]);

    const page = await AdminGroupsPage();
    const html = renderToStaticMarkup(page);

    expect(prismaMock.group.findMany).toHaveBeenCalled();
    expect(html).toContain("Nhóm du lịch");
    expect(html).toContain("linhnguyen");
  });

  it("AD_GROUP_02 - Truy vấn đúng thông tin nhóm và người tạo", async () => {
    prismaMock.group.findMany.mockResolvedValue([]);

    await AdminGroupsPage();

    expect(prismaMock.group.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { created_at: "desc" },
        include: expect.objectContaining({
          creator: expect.any(Object),
          _count: expect.objectContaining({
            select: expect.objectContaining({
              members: true,
              bills: true,
              messages: true,
            }),
          }),
        }),
      }),
    );
  });

  it("AD_GROUP_03 - Hiển thị số lượng thành viên của nhóm", async () => {
    prismaMock.group.findMany.mockResolvedValue([
      {
        id: "group-01",
        name: "Nhóm du lịch",
        created_at: new Date(),
        creator: {
          hodem: "Nguyen",
          tenlot: "",
          ten: "Linh",
          username: "linhnguyen",
        },
        _count: {
          members: 5,
          bills: 2,
          messages: 8,
        },
      },
    ]);

    const page = await AdminGroupsPage();
    const html = renderToStaticMarkup(page);

    expect(html).toContain("Nhóm du lịch");
    expect(html).toContain("5");
  });

  it("AD_GROUP_04 - Hiển thị số lượng bill và tin nhắn", async () => {
    prismaMock.group.findMany.mockResolvedValue([
      {
        id: "group-01",
        name: "Nhóm du lịch",
        created_at: new Date(),
        creator: {
          hodem: "Nguyen",
          tenlot: "",
          ten: "Linh",
          username: "linhnguyen",
        },
        _count: {
          members: 4,
          bills: 3,
          messages: 10,
        },
      },
    ]);

    const page = await AdminGroupsPage();
    const html = renderToStaticMarkup(page);

    expect(html).toContain("3");
    expect(html).toContain("10");
  });

  it("AD_GROUP_05 - Hiển thị trạng thái khi chưa có nhóm", async () => {
    prismaMock.group.findMany.mockResolvedValue([]);

    const page = await AdminGroupsPage();
    const html = renderToStaticMarkup(page);

    expect(prismaMock.group.findMany).toHaveBeenCalled();
    expect(html.length).toBeGreaterThan(0);
  });
});