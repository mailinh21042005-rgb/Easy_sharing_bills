import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const admin = await requireAdmin();

  return (
    <main className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-[220px_1fr]">
      <aside className="h-fit rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="mb-2 text-xl font-bold">
          Admin Panel
        </h2>

        <p className="mb-5 text-sm text-[var(--text-muted)]">
          Xin chào, {admin.ten}
        </p>

        <nav className="flex flex-col gap-2">
          <Link href="/admin">Tổng quan</Link>
          <Link href="/admin/users">Người dùng</Link>
          <Link href="/admin/groups">Nhóm</Link>
          <Link href="/admin/bills">Hóa đơn</Link>
          <Link href="/">Quay lại trang chủ</Link>
        </nav>
      </aside>

      <section className="min-w-0">
        {children}
      </section>
    </main>
  );
}
