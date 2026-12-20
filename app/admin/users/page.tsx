import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      hodem: true,
      tenlot: true,
      ten: true,
      username: true,
      email: true,
      dienthoai: true,
      createdAt: true,
      role: {
        select: {
          role_name: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Quản lý người dùng
        </h1>

        <p className="mt-2 text-[var(--text-muted)]">
          Danh sách tài khoản trong hệ thống Easy Sharing Bills
        </p>
      </div>

      <div className="hud-card overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border)] p-5">
          <p className="text-sm text-[var(--text-muted)]">
            Tổng số người dùng
          </p>

          <p className="mt-2 text-3xl font-bold">
            {users.length.toLocaleString("vi-VN")}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--surface-soft)] text-[var(--text-muted)]">
              <tr>
                <th className="whitespace-nowrap px-5 py-4">STT</th>
                <th className="whitespace-nowrap px-5 py-4">Họ và tên</th>
                <th className="whitespace-nowrap px-5 py-4">Username</th>
                <th className="whitespace-nowrap px-5 py-4">Email</th>
                <th className="whitespace-nowrap px-5 py-4">Điện thoại</th>
                <th className="whitespace-nowrap px-5 py-4">Vai trò</th>
                <th className="whitespace-nowrap px-5 py-4">Ngày tạo</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user, index) => {
                const fullName = [
                  user.hodem,
                  user.tenlot,
                  user.ten,
                ]
                  .filter(Boolean)
                  .join(" ");

                const isAdmin = user.role.role_name === "Admin";

                return (
                  <tr
                    key={user.id}
                    className="border-t border-[var(--border)] transition hover:bg-[var(--surface-soft)]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      {index + 1}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-medium">
                      {fullName}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {user.username}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {user.email}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {user.dienthoai || "Chưa cập nhật"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          isAdmin
                            ? "bg-yellow-500/15 text-yellow-500"
                            : "bg-blue-500/15 text-blue-500"
                        }`}
                      >
                        {user.role.role_name}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {new Date(user.createdAt).toLocaleDateString(
                        "vi-VN",
                      )}
                    </td>
                  </tr>
                );
              })}

              {users.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-[var(--text-muted)]"
                  >
                    Chưa có người dùng nào trong hệ thống.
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