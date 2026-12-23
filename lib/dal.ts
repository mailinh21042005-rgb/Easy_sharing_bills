import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const getSession = cache(async () => {
  return auth.api.getSession({
    headers: await headers(),
  });
});

export const requireUser = cache(async () => {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      is_active: true,
    },
  });

  if (!user || !user.is_active) {
    redirect("/login?error=account-disabled");
  }

  return session.user;
});