import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/dal';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await requireUser();
  const currentUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: { select: { role_name: true } } },
  });

  if (!currentUser) redirect('/login');
  if (currentUser.role.role_name !== 'Admin') redirect('/');

  const [tongUser, tongNhom, tongTinNhan, banBeTheoTrangThai, danhSachNhom] =
    await Promise.all([
      prisma.user.count(),
      prisma.group.count(),
      prisma.chatMessage.count(),
      prisma.friend.groupBy({
        by: ['status'],
        _count: { user_id: true },
        orderBy: { _count: { user_id: 'desc' } },
      }),
      prisma.group.findMany({
        include: {
          creator: {
            select: { hodem: true, tenlot: true, ten: true },
          },
          _count: {
            select: { members: true, messages: true },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
    ]);

  return (
    <main className="mx-auto max-w-4xl space-y-8 p-6">
      <h1 className="text-2xl font-bold">Tổng quan Easy Sharing Bills</h1>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Người dùng</p>
          <p className="text-3xl font-semibold">{tongUser}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Nhóm chia tiền</p>
          <p className="text-3xl font-semibold">{tongNhom}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Tin nhắn nhóm</p>
          <p className="text-3xl font-semibold">{tongTinNhan}</p>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Trạng thái kết bạn</h2>
        <div className="flex flex-wrap gap-3">
          {banBeTheoTrangThai.map((item) => (
            <div key={item.status} className="rounded-lg border px-4 py-2">
              <span className="font-medium">{item.status}: </span>
              <span>{item._count.user_id}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Danh sách nhóm</h2>
        <ul className="space-y-2">
          {danhSachNhom.map((g) => {
            const tenNguoiTao = [g.creator.hodem, g.creator.tenlot, g.creator.ten]
              .filter(Boolean)
              .join(' ');

            return (
              <li
                key={g.id}
                className="flex items-center justify-between rounded-xl border p-4"
              >
                <div>
                  <p className="font-semibold">{g.name}</p>
                  <p className="text-sm text-gray-500">Tạo bởi: {tenNguoiTao}</p>
                </div>
                <div className="text-right text-sm text-gray-600">
                  <p>{g._count.members} thành viên</p>
                  <p>{g._count.messages} tin nhắn</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}