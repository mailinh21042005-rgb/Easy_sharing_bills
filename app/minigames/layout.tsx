import type { ReactNode } from "react";
import RequireAuth from "@/components/RequireAuth";

export default function MinigamesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RequireAuth message="Vui lòng đăng nhập để tham gia minigame.">
      {children}
    </RequireAuth>
  );
}