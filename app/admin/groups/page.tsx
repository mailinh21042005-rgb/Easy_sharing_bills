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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Quản lý nhóm
        </h1>
        <p className="mt-2 text-[var(--text-muted)]">
          Theo dõi các nhóm và hoạt động trong hệ thống.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Tổng số nhóm", value: groups.length },
          { label: "Tổng thành viên trong các nhóm", value: totalMembers },
          { label: "Hóa đơn trong nhóm", value: totalBills },
        ].map((item) => (
          <div key={item.label} className="hud-card rounded-2xl p-5">
            <p className="text-sm text-[var(--text-muted)]">
              {item.label}
            </p>
            <p className="mt-3 text-3xl font-bold">
              {item.value.toLocaleString("vi-VN")}
            </p>
          </div>
        ))}
      </div>

      <div className="hud-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border)] p-5">
          <h2 className="text-lg font-semibold">
            Danh sách nhóm
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--surface-soft)] text-[var(--text-muted)]">
              <tr>
                <th className="whitespace-nowrap px-5 py-4">ID</th>
                <th className="whitespace-nowrap px-5 py-4">Tên nhóm</th>
                <th className="whitespace-nowrap px-5 py-4">Người tạo</th>
                <th className="whitespace-nowrap px-5 py-4">Thành viên</th>
                <th className="whitespace-nowrap px-5 py-4">Hóa đơn</th>
                <th className="whitespace-nowrap px-5 py-4">Tin nhắn</th>
                <th className="whitespace-nowrap px-5 py-4">Ngày tạo</th>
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
                    className="border-t border-[var(--border)] hover:bg-[var(--surface-soft)]"
                  >
                    <td className="px-5 py-4">{group.id}</td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                      {group.name}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div>{creatorName}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        @{group.creator.username}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      {group._count.members}
                    </td>

                    <td className="px-5 py-4">
                      {group._count.bills}
                    </td>

                    <td className="px-5 py-4">
                      {group._count.messages}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {new Date(group.created_at).toLocaleDateString("vi-VN")}
                    </td>
                  </tr>
                );
              })}

              {groups.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-[var(--text-muted)]"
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