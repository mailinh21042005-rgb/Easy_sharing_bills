
"use client";

import Link from "next/link";
import { Gamepad2, Rocket, Ghost, Layers } from "pulsoicon-react";

const games = [
  {
    id: "asteroids",
    name: "Asteroid",
    description: "Điều khiển phi thuyền và né tránh thiên thạch.",
    icon: Rocket,
    href: "/minigames/asteroids",
    available: true,
  },
  {
    id: "pacman",
    name: "Pacman",
    description: "Khám phá mê cung và tránh các chướng ngại vật.",
    icon: Ghost,
    href: "/minigames/pacman",
    available: true,
  },
  {
    id: "tealeaf",
    name: "Bốc bài",
    description: "Xáo bài và khám phá ý nghĩa lá bài ngẫu nhiên.",
    icon: Layers,
    href: "/minigames/tealeaf",
    available: true,
  },
];

export default function MinigamesPage() {
  return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <Gamepad2 size={22} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">
              Minigame
            </h1>

            <p className="text-sm text-[var(--text-muted)]">
              Vòng quay may mắn và trò chơi chia tiền cùng nhóm
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => {
            const Icon = game.icon;

            return (
              <article
                key={game.id}
                className="hud-card flex flex-col rounded-3xl p-6"
              >
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
                  <Icon size={32} />
                </div>

                <h2 className="text-lg font-semibold text-[var(--text)]">
                  {game.name}
                </h2>

                <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">
                  {game.description}
                </p>

                {game.available ? (
                  <Link
                    href={game.href}
                    className="mt-6 flex min-h-11 items-center justify-center rounded-xl [background:var(--button-primary)] px-4 py-3 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
                  >
                    Chơi ngay
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="mt-6 min-h-11 cursor-not-allowed rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-medium text-[var(--text-muted)] opacity-60"
                  >
                    Đang tích hợp
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </main>
  );
}
