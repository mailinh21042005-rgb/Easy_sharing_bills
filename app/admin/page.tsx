import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [
    totalUsers,
    totalGroups,
    totalBills,
    totalMessages,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.group.count(),
    prisma.bill.count(),
    prisma.chatMessage.count(),
  ]);

  const stats = [
    { label: "Người dùng", value: totalUsers },
    { label: "Nhóm", value: totalGroups },
    { label: "Hóa đơn", value: totalBills },
    { label: "Tin nhắn", value: totalMessages },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Tổng quan hệ thống
        </h1>
        <p className="mt-2 text-[var(--text-muted)]">
          Thống kê hoạt động Easy Sharing Bills
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
          </div>
        ))}
      </div>
    </div>
  );
}
