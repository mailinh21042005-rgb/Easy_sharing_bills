import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminGroupsPage() {
  const groups = await prisma.group.findMany({
    orderBy: {
      created_at: "desc",
    },
    include: {
      creator: {
        select: {
          hodem: true,
          tenlot: true,
          ten: true,
          username: true,
        },
      },
      _count: {
        select: {
          members: true,
          bills: true,
          messages: true,
        },
      },
    },
  });

  const totalMembers = groups.reduce(
    (sum, group) => sum + group._count.members,
    0,
  );

  const totalBills = groups.reduce(
    (sum, group) => sum + group._count.bills,
    0,
  );

  const totalMessages = groups.reduce(
    (sum, group) => sum + group._count.messages,
    0,
  );

  const averageMembers =
    groups.length > 0
      ? (totalMembers / groups.length).toFixed(1)
      : "0";

  const stats = [
    {
      label: "Tổng số nhóm",
      value: groups.length,
      description: "Nhóm được tạo trên hệ thống",
    },
    {
      label: "Tổng thành viên",
      value: totalMembers,
      description: "Số thành viên thuộc các nhóm",
    },
    {
      label: "Tổng hóa đơn",
      value: totalBills,
      description: "Hóa đơn được tạo trong nhóm",
    },
    {
      label: "Tổng tin nhắn",
      value: totalMessages,
      description: "Tin nhắn trong các nhóm",
    },
    {
      label: "Thành viên trung bình",
      value: averageMembers,
      description: "Số thành viên trung bình mỗi nhóm",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Tiêu đề */}
      <div>
        <h1 className="text-3xl font-bold">
          Quản lý nhóm
        </h1>

        <p className="mt-2 text-[var(--text-muted)]">
          Theo dõi danh sách nhóm, thành viên và hoạt động
          trên hệ thống Easy Sharing Bills.
        </p>
      </div>

      {/* Thống kê */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((item) => (
          <div
            key={item.label}
            className="hud-card rounded-2xl p-5"
          >
            <p className="text-sm text-[var(--text-muted)]">
              {item.label}
            </p>

            <p className="mt-3 text-3xl font-bold">
              {item.value.toLocaleString("vi-VN")}
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Danh sách nhóm */}
      <div className="hud-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">
                Danh sách nhóm
              </h2>

              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Tổng cộng {groups.length.toLocaleString("vi-VN")} nhóm.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--surface-soft)] text-[var(--text-muted)]">
              <tr>
                <th className="whitespace-nowrap px-5 py-4">
                  ID
                </th>

                <th className="whitespace-nowrap px-5 py-4">
                  Tên nhóm
                </th>

                <th className="whitespace-nowrap px-5 py-4">
                  Người tạo
                </th>

                <th className="whitespace-nowrap px-5 py-4">
                  Thành viên
                </th>

                <th className="whitespace-nowrap px-5 py-4">
                  Hóa đơn
                </th>

                <th className="whitespace-nowrap px-5 py-4">
                  Tin nhắn
                </th>

                <th className="whitespace-nowrap px-5 py-4">
                  Ngày tạo
                </th>
              </tr>
            </thead>

            <tbody>
              {groups.map((group) => {
                const creatorName = [
                  group.creator.hodem,
                  group.creator.tenlot,
                  group.creator.ten,
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <tr
                    key={group.id}
                    className="border-t border-[var(--border)] transition hover:bg-[var(--surface-soft)]"
                  >
                    <td className="px-5 py-4 text-[var(--text-muted)]">
                      #{group.id}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                      {group.name}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="font-medium">
                        {creatorName || "Chưa xác định"}
                      </div>

                      <div className="text-xs text-[var(--text-muted)]">
                        @{group.creator.username}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      {group._count.members.toLocaleString("vi-VN")}
                    </td>

                    <td className="px-5 py-4">
                      {group._count.bills.toLocaleString("vi-VN")}
                    </td>

                    <td className="px-5 py-4">
                      {group._count.messages.toLocaleString("vi-VN")}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-[var(--text-muted)]">
                      {new Date(group.created_at).toLocaleDateString(
                        "vi-VN",
                        {
                          timeZone: "Asia/Ho_Chi_Minh",
                        },
                      )}
                    </td>
                  </tr>
                );
              })}

              {groups.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-[var(--text-muted)]"
                  >
                    Chưa có nhóm nào trong hệ thống.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}