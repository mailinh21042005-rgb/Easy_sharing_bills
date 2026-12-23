import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// The page DAL requireUser redirects to /login; JSON APIs must instead
// return an HTTP status while preserving the same session/active-user checks.
export async function requireReputationApiUser(req: Request) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session?.user) {
    return { ok: false, status: 401, error: "Bạn chưa đăng nhập." } as const;
  }

  const userId = String(session.user.id);
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: { is_active: true },
  });

  if (!account?.is_active) {
    return { ok: false, status: 403, error: "Tài khoản không hoạt động." } as const;
  }

  return { ok: true, userId } as const;
}
