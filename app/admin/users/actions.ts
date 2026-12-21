"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ActionResult = {
  success: boolean;
  message: string;
};

export async function setUserActive(
  targetUserId: string,
  isActive: boolean,
): Promise<ActionResult> {
  try {
    // 1. Xác thực người đang thực hiện thao tác
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return {
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      };
    }

    // 2. Kiểm tra quyền Admin từ database
    const currentAdmin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        is_active: true,
        role: {
          select: {
            role_name: true,
          },
        },
      },
    });

    if (
      !currentAdmin ||
      !currentAdmin.is_active ||
      currentAdmin.role.role_name !== "Admin"
    ) {
      return {
        success: false,
        message: "Bạn không có quyền thực hiện thao tác này.",
      };
    }

    // 3. Không cho Admin tự vô hiệu hóa chính mình
    if (!isActive && currentAdmin.id === targetUserId) {
      return {
        success: false,
        message: "Bạn không thể vô hiệu hóa tài khoản của chính mình.",
      };
    }

    // 4. Cập nhật trạng thái trong transaction
    await prisma.$transaction(
      async (tx) => {
        const targetUser = await tx.user.findUnique({
          where: { id: targetUserId },
          select: {
            id: true,
            is_active: true,
            role: {
              select: {
                role_name: true,
              },
            },
          },
        });

        if (!targetUser) {
          throw new Error("Không tìm thấy tài khoản.");
        }

        if (targetUser.is_active === isActive) {
          return;
        }

        // Không cho vô hiệu hóa Admin cuối cùng
        if (
          !isActive &&
          targetUser.role.role_name === "Admin"
        ) {
          const activeAdminCount = await tx.user.count({
            where: {
              is_active: true,
              role: {
                role_name: "Admin",
              },
            },
          });

          if (activeAdminCount <= 1) {
            throw new Error(
              "Không thể vô hiệu hóa Admin cuối cùng trong hệ thống.",
            );
          }
        }

        // Thu hồi tất cả phiên đăng nhập khi khóa tài khoản
        if (!isActive) {
          await tx.session.deleteMany({
            where: {
              userId: targetUserId,
            },
          });
        }

        // Chỉ cập nhật trạng thái, không xóa User
        await tx.user.update({
          where: {
            id: targetUserId,
          },
          data: {
            is_active: isActive,
          },
        });
      },
      {
        isolationLevel: "Serializable",
      },
    );

    revalidatePath("/admin/users");

    return {
      success: true,
      message: isActive
        ? "Đã kích hoạt lại tài khoản."
        : "Đã vô hiệu hóa tài khoản.",
    };
  } catch (error) {
    console.error("setUserActive error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Không thể cập nhật trạng thái tài khoản.",
    };
  }
}
