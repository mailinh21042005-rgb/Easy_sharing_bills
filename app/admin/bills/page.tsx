import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminBillsPage() {
  const bills = await prisma.bill.findMany({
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
      group: {
        select: {
          name: true,
        },
      },
      _count: {
        select: {
          items: true,
          participants: true,
        },
      },
      participants: {
        select: {
          total_owed: true,
          is_paid: true,
        },
      },
    },
  });

  const totalAmount = bills.reduce(
    (sum, bill) => sum + bill.grand_total,
    0,
  );

  const totalPaid = bills.reduce(
    (sum, bill) =>
      sum +
      bill.participants
        .filter((participant) => participant.is_paid)
        .reduce((paid, participant) => paid + participant.total_owed, 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Quản lý hóa đơn
        </h1>
        <p className="mt-2 text-[var(--text-muted)]">
          Theo dõi hóa đơn và tình trạng thanh toán trong hệ thống.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Tổng số hóa đơn",
            value: bills.length.toLocaleString("vi-VN"),
          },
          {
            label: "Tổng giá trị hóa đơn",
            value: `${totalAmount.toLocaleString("vi-VN")} ₫`,
          },
        ].map((item) => (
          <div key={item.label} className="hud-card rounded-2xl p-5">
            <p className="text-sm text-[var(--text-muted)]">
              {item.label}
            </p>
            <p className="mt-3 text-2xl font-bold">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="hud-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border)] p-5">
          <h2 className="text-lg font-semibold">
            Danh sách hóa đơn
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--surface-soft)] text-[var(--text-muted)]">
              <tr>
                <th className="whitespace-nowrap px-5 py-4">Mã HĐ</th>
                <th className="whitespace-nowrap px-5 py-4">Tên hóa đơn</th>
                <th className="whitespace-nowrap px-5 py-4">Người tạo</th>
                <th className="whitespace-nowrap px-5 py-4">Nhóm</th>
                <th className="whitespace-nowrap px-5 py-4">Tổng tiền</th>
                <th className="whitespace-nowrap px-5 py-4">Món</th>
                <th className="whitespace-nowrap px-5 py-4">Người tham gia</th>
                <th className="whitespace-nowrap px-5 py-4">Ngày tạo</th>
              </tr>
            </thead>

            <tbody>
              {bills.map((bill) => {
                const creatorName = [
                  bill.creator.hodem,
                  bill.creator.tenlot,
                  bill.creator.ten,
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <tr
                    key={bill.id}
                    className="border-t border-[var(--border)] hover:bg-[var(--surface-soft)]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      #{bill.id}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                      {bill.title || "Hóa đơn không tên"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div>{creatorName}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        @{bill.creator.username}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {bill.group?.name || "Tự chia bill"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                      {bill.grand_total.toLocaleString("vi-VN")} ₫
                    </td>

                    <td className="px-5 py-4">
                      {bill._count.items}
                    </td>

                    <td className="px-5 py-4">
                      {bill._count.participants}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {new Date(bill.created_at).toLocaleDateString("vi-VN")}
                    </td>
                  </tr>
                );
              })}

              {bills.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-[var(--text-muted)]"
                  >
                    Chưa có hóa đơn nào trong hệ thống.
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