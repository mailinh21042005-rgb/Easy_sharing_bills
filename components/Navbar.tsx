"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Gamepad2,
  Home,
  LogOut,
  Receipt,
  Sparkles,
  UserRound,
  UserPlus,
  Users,
} from "pulsoicon-react";
import ThemeToggle from "./ThemeToggle";
import UserAvatar from "./UserAvatar";
import { authClient } from "@/lib/auth-client";

const NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: Home },
  { href: "/groups", label: "Nhóm của tôi", icon: Users, hasBadge: true },
  { href: "/scan-bill", label: "Quét bill", icon: Receipt },
  { href: "/notifications", label: "Thông báo", icon: Bell },
  { href: "/minigames", label: "Minigame", icon: Gamepad2 },
];

export default function Navbar() {
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();
  const [hasNewNotif, setHasNewNotif] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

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

  const userName = session?.user.ten || session?.user.name || "";
  const userAvatar = session?.user.avatar ?? session?.user.image;
  const isLoggedIn = Boolean(session?.user);

  const handleLogout = async () => {
    setLogoutError("");
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setLogoutError(error.message || "Không thể đăng xuất.");
        return;
      }
      setIsDropdownOpen(false);
      router.push("/login");
      router.refresh();
    } catch {
      setLogoutError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    }
  };

  return (
    <>
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          {/* Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 transition hover:opacity-80"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl [background:var(--button-primary)] text-[var(--button-primary-text)]">
              <Sparkles size={20} />
            </div>
            <span className="hidden text-xl font-semibold tracking-tight text-[var(--primary)] sm:block">
              Share Money
            </span>
          </Link>

          {/* Desktop Navigation (>= 1280px) - Bọc khung viên thuốc */}
          <div className="hidden items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-sm backdrop-blur-md xl:flex">
            {NAV_ITEMS.map(({ href, label, hasBadge }) => {
              const isActive = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => {
                    if (href === "/groups" || href === "/notifications") {
                      setHasNewNotif(false);
                    }
                  }}
                  className={`relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition ${
                    isActive
                      ? "[background:var(--button-primary)] font-semibold text-[var(--button-primary-text)] shadow-sm"
                      : "font-medium text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)]"
                  }`}
                >
                  {label}
                  {hasBadge && hasNewNotif && (
                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--danger)] opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--danger)]" />
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-3">
            <ThemeToggle />

            {isSessionPending ? (
              <div aria-hidden="true" className="h-10 w-24" />
            ) : isLoggedIn ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 transition hover:opacity-80 focus:outline-none sm:gap-3"
                >
                  <UserAvatar
                    src={userAvatar}
                    name={userName}
                    className="h-10 w-10 shadow-sm"
                  />
                  <span className="hidden max-w-[100px] truncate whitespace-nowrap text-sm font-medium text-[var(--text)] sm:block">
                    {userName}
                  </span>
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-white py-1.5 shadow-xl dark:bg-[#14141c]">
                    <Link
                      href="/profile"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-soft)]"
                    >
                      <UserRound size={17} className="text-[var(--primary)]" />
                      <span>Hồ sơ</span>
                    </Link>
                    <Link
                      href="/friends"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-soft)]"
                    >
                      <UserPlus size={17} className="text-[var(--primary)]" />
                      <span>Bạn bè</span>
                    </Link>
                    <div className="mx-3 my-1 h-px bg-[var(--border)]" />
                    {logoutError && (
                      <p
                        role="alert"
                        className="px-4 py-2 text-xs text-[var(--danger)]"
                      >
                        {logoutError}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
                    >
                      <LogOut size={17} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <Link
                  href="/login?mode=signup"
                  className="whitespace-nowrap text-sm font-medium text-[var(--text)] transition hover:opacity-80"
                >
                  Đăng ký
                </Link>
                <Link
                  href="/login"
                  className="whitespace-nowrap rounded-full [background:var(--button-primary)] px-4 py-2 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
                >
                  Đăng nhập
                </Link>
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* Bottom Icon Navbar (< 1280px) */}
      <nav
        aria-label="Điều hướng dưới cùng"
        className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 shadow-[0_8px_30px_var(--shadow)] backdrop-blur-xl xl:hidden"
      >
        <div className="flex items-center justify-around">
          {NAV_ITEMS.map(({ href, label, icon: Icon, hasBadge }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                title={label}
                onClick={() => {
                  if (href === "/groups" || href === "/notifications") {
                    setHasNewNotif(false);
                  }
                }}
                className={`relative flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isActive
                    ? "[background:var(--button-primary)] text-[var(--button-primary-text)] shadow-[0_0_16px_var(--primary-soft)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary)]"
                }`}
              >
                <Icon size={20} />
                {hasBadge && hasNewNotif && (
                  <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--danger)] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--danger)]" />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}