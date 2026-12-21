import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import UserAvatar from "@/components/UserAvatar";
import AvatarImageControl from "./avatar-image-control";
import CoverImageControl from "./cover-image-control";
import DeleteAccountControl from "./delete-account-control";
import ProfileForm from "./profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();

  const profile = await prisma.user.findUnique({
    where: {
      id: user.id,
    },
    select: {
      email: true,
      hodem: true,
      tenlot: true,
      ten: true,
      username: true,
      dienthoai: true,
      coverImage: true,
      avatar: true,
      image: true,
      diaChi: true,
      isDiaChiPublic: true,
      soTaiKhoan: true,
      isSoTaiKhoanPublic: true,
      nganHang: true,
      isNganHangPublic: true,
      role: {
        select: {
          role_name: true,
        },
      },
    },
  });

  if (!profile) {
    redirect("/login");
  }

  const isAdmin = profile.role.role_name === "Admin";

  const fullName = [
    profile.hodem,
    profile.tenlot,
    profile.ten,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Thông tin tài khoản */}
      <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {/* Ảnh bìa */}
        <div
          className="relative h-32 bg-gradient-to-r from-pink-500/70 via-violet-600/80 to-purple-700/80 bg-cover bg-center sm:h-40"
          style={
            profile.coverImage
              ? {
                  backgroundImage: `url("${profile.coverImage}")`,
                }
              : undefined
          }
        >
          <CoverImageControl />
        </div>

        {/* Thông tin cơ bản */}
        <div className="relative -mt-12 flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:px-8">
          <div className="relative shrink-0">
            <UserAvatar
              src={profile.avatar || profile.image}
              name={fullName}
              className="h-24 w-24 rounded-2xl border-4 border-[var(--surface)] text-2xl shadow-lg"
            />

            <AvatarImageControl />
          </div>

          <div className="min-w-0 flex-1 pt-10 pb-1 sm:pt-12">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold text-[var(--text)]">
                {fullName}
              </h1>

              {isAdmin && (
                <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-500">
                  Quản trị viên
                </span>
              )}
            </div>

            <p className="mt-1 truncate text-sm text-[var(--text-muted)]">
              {profile.email}
            </p>
          </div>

          <span className="mb-1 w-fit rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
            @{profile.username}
          </span>
        </div>
      </section>

      <div className="mt-6">
        <ProfileForm
          isAdmin={isAdmin}
          initialValues={{
            email: profile.email,
            hodem: profile.hodem,
            tenlot: profile.tenlot ?? "",
            ten: profile.ten,
            username: profile.username,
            dienthoai: profile.dienthoai ?? "",
            diaChi: profile.diaChi ?? "",
            isDiaChiPublic: profile.isDiaChiPublic,
            soTaiKhoan: profile.soTaiKhoan ?? "",
            isSoTaiKhoanPublic: profile.isSoTaiKhoanPublic,
            nganHang: profile.nganHang ?? "",
            isNganHangPublic: profile.isNganHangPublic,
          }}
        />
      </div>

      {/* Chỉ User mới được hiển thị chức năng xóa tài khoản */}
      {!isAdmin && <DeleteAccountControl />}
    </main>
  );
}