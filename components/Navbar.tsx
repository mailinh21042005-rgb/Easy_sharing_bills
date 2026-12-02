"use client";

import ThemeToggle from "./ThemeToggle";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { getSocket } from "@/lib/socket";

interface StoredUser {
  id: number;
  ten: string;
  username: string;
}

const NAV_LINKS = [
  { href: "/", label: "Trang chủ", icon: "🏠" },
  { href: "/groups", label: "Nhóm của tôi", icon: "👥", hasDot: true },
  { href: "/notifications", label: "Thông báo", icon: "🔔", clearsNotif: true },
  { href: "/scan-bill", label: "Quét bill", icon: "🧾" },
  { href: "/minigames", label: "Minigame", icon: "🎮" },
];

export default function Navbar() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [hasNewNotif, setHasNewNotif] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const socket = getSocket();
    socket.emit("userLogin", user.id);

    const handleNotification = () => setHasNewNotif(true);
    socket.on("newNotification", handleNotification);

    return () => {
      socket.off("newNotification", handleNotification);
    };
  }, [user]);

  useEffect(() => {
    const handleClearNotif = () => setHasNewNotif(false);
    window.addEventListener("clearNavbarNotif", handleClearNotif);
    return () =>
      window.removeEventListener("clearNavbarNotif", handleClearNotif);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const userName = user?.ten || "";
  const isLoggedIn = Boolean(user);
  const avatarLetter = userName ? userName.charAt(0).toUpperCase() : "U";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsDropdownOpen(false);
    router.push("/login");
  };

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname === "/dashboard"
      : pathname?.startsWith(href);

 return (
    <header className="sticky top-0 z-40 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">        {/* Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 transition"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl [background:var(--button-primary)] text-lg text-[var(--button-primary-text)] shadow-[0_0_16px_var(--primary-soft)] transition group-hover:scale-105">
            ✦
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="text-lg font-bold tracking-wider uppercase text-[var(--text)] leading-none">
              Share <span className="text-[var(--primary)]">Money</span>
            </span>
            <span className="mt-0.5 text-[10px] tracking-[0.2em] uppercase text-[var(--text-soft)]">
              Split System
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden xl:flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2 py-1.5">
          {NAV_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (item.hasDot || item.clearsNotif) setHasNewNotif(false);
                }}
                className={`relative rounded-full px-4 py-1.5 text-sm transition whitespace-nowrap ${
                  active
                    ? "bg-[var(--primary-soft)] font-semibold text-[var(--primary)] shadow-[inset_0_0_0_1px_var(--border-strong)]"
                    : "font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)]"
                }`}
              >
                {item.label}
                {item.hasDot && hasNewNotif && (
                  <span className="absolute right-1.5 top-1 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--danger)] opacity-75"></span>
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--danger)]"></span>
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Control Area */}
        <div className="flex shrink-0 items-center gap-3">
          <ThemeToggle />

          {isLoggedIn ? (
            <div className="relative flex items-center" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-1 pr-3 transition hover:border-[var(--border-strong)] focus:outline-none"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--avatar-background)] text-sm font-bold text-[var(--avatar-text)]">
                  {avatarLetter}
                </div>
                <span className="hidden text-sm font-medium text-[var(--text)] sm:block whitespace-nowrap max-w-[100px] truncate">
                  {userName}
                </span>
              </button>

              {isDropdownOpen && (
                <div className="hud-card absolute right-0 top-full mt-3 w-60 rounded-2xl py-2 z-50">
                  <div className="xl:hidden">
                    {NAV_LINKS.map((item) => {
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => {
                            if (item.hasDot || item.clearsNotif)
                              setHasNewNotif(false);
                            setIsDropdownOpen(false);
                          }}
                          className={`relative flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition hover:bg-[var(--surface-soft)] ${
                            active
                              ? "font-semibold text-[var(--primary)] bg-[var(--primary-soft)]"
                              : "font-medium text-[var(--text)]"
                          }`}
                        >
                          <span>
                            {item.icon} {item.label}
                          </span>
                          {item.hasDot && hasNewNotif && (
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--danger)] opacity-75"></span>
                              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--danger)]"></span>
                            </span>
                          )}
                        </Link>
                      );
                    })}
                    <div className="mx-4 my-1.5 h-px bg-[var(--border)]"></div>
                  </div>

                  <Link
                    href="/friends"
                    onClick={() => setIsDropdownOpen(false)}
                    className={`block w-full px-4 py-2.5 text-left text-sm transition hover:bg-[var(--surface-soft)] ${
                      isActive("/friends")
                        ? "font-semibold text-[var(--primary)] bg-[var(--primary-soft)]"
                        : "font-medium text-[var(--text)]"
                    }`}
                  >
                    🤝 Bạn bè
                  </Link>
                  <div className="mx-4 my-1.5 h-px bg-[var(--border)]"></div>
                  <button
                    onClick={handleLogout}
                    className="block w-full px-4 py-2.5 text-left text-sm font-medium text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
                  >
                    🚪 Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <button
                onClick={() => router.push("/register")}
                className="hidden rounded-full border border-[var(--border)] bg-[var(--button-secondary)] px-4 py-2 text-sm font-medium text-[var(--button-secondary-text)] transition hover:border-[var(--border-strong)] sm:block whitespace-nowrap"
              >
                Đăng ký
              </button>
              <button
                onClick={() => router.push("/login")}
                className="rounded-full [background:var(--button-primary)] px-4 py-2 text-sm font-semibold text-[var(--button-primary-text)] shadow-[0_0_16px_var(--primary-soft)] transition hover:opacity-90 whitespace-nowrap"
              >
                Đăng nhập
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}