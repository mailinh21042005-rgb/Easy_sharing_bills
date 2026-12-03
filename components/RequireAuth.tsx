"use client";

import { useEffect, useState, type ReactNode } from "react";

interface RequireAuthProps {
  children: ReactNode;
  message?: string;
}

export default function RequireAuth({
  children,
  message = "Vui lòng đăng nhập để tiếp tục.",
}: RequireAuthProps) {
  const [status, setStatus] = useState<"checking" | "guest" | "authed">(
    "checking"
  );

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        setStatus(parsed?.id ? "authed" : "guest");
      } catch {
        setStatus("guest");
      }
    } else {
      setStatus("guest");
    }
  }, []);

  if (status === "checking") {
    return (
      <main className="mx-auto max-w-7xl px-6 py-20 text-center lg:px-10">
        <p className="text-[var(--text-muted)]">Đang kiểm tra...</p>
      </main>
    );
  }

  if (status === "guest") {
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