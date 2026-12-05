import { redirect } from "next/navigation";
import CompleteProfileForm from "./profile-form";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export default async function CompleteProfilePage() {
  const user = await requireUser();
  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      hodem: true,
      tenlot: true,
      ten: true,
      username: true,
      dienthoai: true,
    },
  });

  if (!profile) redirect("/login");
  if (profile.dienthoai && /^\d{10}$/.test(profile.dienthoai)) {
    redirect("/");
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-xl items-center px-4 py-8">
      <section className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Hoàn tất hồ sơ
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Bổ sung thông tin còn thiếu để bắt đầu sử dụng Share Money.
        </p>
        <CompleteProfileForm
          initialValues={{
            hodem: profile.hodem,
            tenlot: profile.tenlot ?? "",
            ten: profile.ten,
            username: profile.username,
            dienthoai: profile.dienthoai ?? "",
          }}
        />
      </section>
    </main>
  );
}
