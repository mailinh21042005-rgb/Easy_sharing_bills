import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export async function requireAdmin() {
  const sessionUser = await requireUser();

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      hodem: true,
      tenlot: true,
      ten: true,
      username: true,
      role: {
        select: { role_name: true },
      },
    },
  });

  if (!user) redirect("/login");

  if (user.role.role_name !== "Admin") {
    redirect("/");
  }

  return user;
}
