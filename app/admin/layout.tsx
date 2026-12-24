import { requireAdmin } from "@/lib/admin";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();

  return (
    <main className="mx-auto max-w-7xl p-6">
      {children}
    </main>
  );
}