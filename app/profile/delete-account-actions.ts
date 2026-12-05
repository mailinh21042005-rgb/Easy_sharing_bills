"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { accountDeletionSchema } from "@/lib/account-deletion-validation";

export interface AccountDeletionState {
  error: string | null;
  success: boolean;
}

export async function deleteAccount(
  formData: FormData,
): Promise<AccountDeletionState> {
  const user = await requireUser();
  const parsed = accountDeletionSchema.safeParse({
    confirmation: formData.get("confirmation"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Xác nhận xóa tài khoản không hợp lệ.",
      success: false,
    };
  }

  const outcome = await prisma.$transaction(async (transaction) => {
    const [ownedGroups, ownedBills] = await Promise.all([
      transaction.group.count({ where: { created_by: user.id } }),
      transaction.bill.count({ where: { created_by: user.id } }),
    ]);

    if (ownedGroups > 0 || ownedBills > 0) {
      const dependencies = [
        ownedGroups > 0 ? `${ownedGroups} nhóm` : null,
        ownedBills > 0 ? `${ownedBills} hóa đơn` : null,
      ].filter(Boolean);

      return {
        error: `Không thể xóa tài khoản khi bạn còn sở hữu ${dependencies.join(" và ")}. Hãy chuyển quyền sở hữu hoặc xóa chúng trước.`,
        success: false as const,
      };
    }

    const suffix = createHash("sha256")
      .update(user.id)
      .digest("hex")
      .slice(0, 24);
    const updatedUser = await transaction.user.updateMany({
      where: { id: user.id },
      data: {
        email: `deleted-${suffix}@example.invalid`,
        username: `deleted_${suffix}`,
        name: "Tài khoản đã xóa",
        hodem: "Tài khoản",
        tenlot: null,
        ten: "đã xóa",
        dienthoai: null,
        password_hash: "account-deleted",
        emailVerified: false,
        avatar: null,
        coverImage: null,
        image: null,
        diaChi: null,
        isDiaChiPublic: false,
        soTaiKhoan: null,
        isSoTaiKhoanPublic: false,
        nganHang: null,
        isNganHangPublic: false,
      },
    });

    if (updatedUser.count !== 1) {
      throw new Error("Không tìm thấy tài khoản để xóa.");
    }

    await Promise.all([
      transaction.chatMessage.updateMany({
        where: { user_id: user.id },
        data: { message: "Tin nhắn đã bị xóa" },
      }),
      transaction.billParticipant.updateMany({
        where: { user_id: user.id },
        data: { user_id: null },
      }),
      transaction.friend.deleteMany({
        where: {
          OR: [{ user_id: user.id }, { friend_id: user.id }],
        },
      }),
      transaction.groupMember.deleteMany({
        where: { user_id: user.id },
      }),
      transaction.session.deleteMany({
        where: { userId: user.id },
      }),
      transaction.account.deleteMany({
        where: { userId: user.id },
      }),
      transaction.verification.deleteMany({
        where: { identifier: user.email },
      }),
    ]);

    return { error: null, success: true as const };
  });

  if (!outcome.success) return outcome;

  await auth.api.signOut({ headers: await headers() });
  revalidatePath("/", "layout");
  return outcome;
}
