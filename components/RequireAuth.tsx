"use client";

import type { ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

interface RequireAuthProps {
  children: ReactNode;
  message?: string;
}

export default function RequireAuth({
  children,
  message = "Vui lòng đăng nhập để tiếp tục.",
}: RequireAuthProps) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-20 text-center lg:px-10">
        <p className="text-[var(--text-muted)]">Đang kiểm tra...</p>
      </main>
    );
  }

  if (!session?.user) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-20 text-center lg:px-10">
        <h2 className="text-2xl font-bold text-[var(--text)]">
          Bạn chưa đăng nhập
        </h2>
        <p className="mt-2 text-[var(--text-muted)]">{message}</p>
      </main>
    );
  }

  return <>{children}</>;
}