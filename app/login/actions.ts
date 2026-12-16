"use server";

import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export async function getLoginRedirectPath() {
  const sessionUser = await requireUser();

  const user = await prisma.user.findUnique({
    where: {
      id: sessionUser.id,
    },
    select: {
      role: {
        select: {
          role_name: true,
        },
      },
    },
  });

  if (!user) {
    return "/login";
  }

  return user.role.role_name === "Admin" ? "/admin" : "/";
}