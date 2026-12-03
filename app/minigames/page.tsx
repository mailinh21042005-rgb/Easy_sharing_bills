"use client";

import { Gamepad2 } from "pulsoicon-react";
import RequireAuth from "@/components/RequireAuth";

export default function MinigamesPage() {
  return (
    <RequireAuth message="Vui lòng đăng nhập để tham gia minigame.">
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Gamepad2 size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Minigame</h1>
            <p className="text-sm text-[var(--text-muted)]">
              Vòng quay may mắn và trò chơi chia tiền cùng nhóm
            </p>
          </div>
        </div>

        <div className="hud-card rounded-3xl p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            Các minigame chia bill đang được tích hợp.
          </p>
        </div>
      </main>
    </RequireAuth>
  );
}