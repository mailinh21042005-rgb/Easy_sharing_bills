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

type BadgeKey = "groups" | "notifications";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
  badgeKey?: BadgeKey;
};

// Menu dành cho User
const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Trang chủ", icon: Home },
  {
    href: "/groups",
    label: "Nhóm của tôi",
    icon: Users,
    badgeKey: "groups",
  },
  { href: "/scan-bill", label: "Quét bill", icon: Receipt },
  {
    href: "/notifications",
    label: "Thông báo",
    icon: Bell,
    badgeKey: "notifications",
  },
  { href: "/minigames", label: "Minigame", icon: Gamepad2 },
];

// Menu dành cho Admin
const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Tổng quan", icon: Home },
  { href: "/admin/users", label: "Người dùng", icon: UserRound },
  { href: "/admin/groups", label: "Nhóm", icon: Users },
  { href: "/admin/bills", label: "Hóa đơn", icon: Receipt },
];

export default function Navbar() {
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();

  const [badges, setBadges] = useState<Record<BadgeKey, boolean>>({
    groups: false,
    notifications: false,
  });

  const [isAdmin, setIsAdmin] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const isLoggedIn = Boolean(session?.user);

  // Kiểm tra quyền Admin từ server
  useEffect(() => {
    if (isSessionPending) return;

    if (!isLoggedIn) {
      setIsAdmin(false);
      return;
    }

    let cancelled = false;

    async function checkAdmin() {
      try {
        const response = await fetch("/api/auth/role", {
          cache: "no-store",
        });

        if (!response.ok) {
          if (!cancelled) setIsAdmin(false);
          return;
        }

        const data = await response.json();

        if (!cancelled) {
          setIsAdmin(data.isAdmin === true);
        }
      } catch {
        if (!cancelled) setIsAdmin(false);
      }
    }

    void checkAdmin();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, isSessionPending]);

  // Chọn menu theo quyền tài khoản
  const currentNavItems = isAdmin ? ADMIN_NAV_ITEMS : NAV_ITEMS;

  // Kiểm tra lời mời kết bạn và tin nhắn chưa đọc
  useEffect(() => {
    if (!isLoggedIn) {
      setBadges({
        groups: false,
        notifications: false,
      });
      return;
    }

    let isCancelled = false;

    const checkUnread = async () => {
      try {
        const res = await fetch("/api/notifications/unread", {
          cache: "no-store",
        });

        if (!res.ok || isCancelled) return;

        const data = await res.json();

        setBadges({
          groups: Boolean(data.hasUnreadGroups),
          notifications: Boolean(data.hasUnreadNotifications),
        });
      } catch {
        // Bỏ qua lỗi mạng tạm thời
      }
    };

    void checkUnread();

    const handleClearGroups = () =>
      setBadges((prev) => ({
        ...prev,
        groups: false,
      }));

    const handleRefresh = () => {
      void checkUnread();
    };

    window.addEventListener("clearNavbarNotif", handleClearGroups);
    window.addEventListener("refreshNavbarNotif", handleRefresh);
    window.addEventListener("focus", handleRefresh);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void checkUnread();
      }
    }, 10000);

    return () => {
      isCancelled = true;
      window.removeEventListener("clearNavbarNotif", handleClearGroups);
      window.removeEventListener("refreshNavbarNotif", handleRefresh);
      window.removeEventListener("focus", handleRefresh);
      clearInterval(timer);
    };
  }, [isLoggedIn, pathname]);

  // Đóng dropdown khi click bên ngoài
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

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const userName = session?.user.ten || session?.user.name || "";
  const userAvatar = session?.user.avatar ?? session?.user.image;

  // Đăng xuất
  const handleLogout = async () => {
    setLogoutError("");

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setLogoutError(error.message || "Không thể đăng xuất.");
        return;
      }

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setIsDropdownOpen(false);

      router.push("/login");
      router.refresh();
    } catch {
      setLogoutError(
        "Không thể kết nối đến máy chủ. Vui lòng thử lại.",
      );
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

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-sm backdrop-blur-md xl:flex">
            {currentNavItems.map(
              ({ href, label, badgeKey }) => {
                const isActive =
                  pathname === href ||
                  (href !== "/" && pathname.startsWith(`${href}/`));

                const showBadge = badgeKey
                  ? badges[badgeKey]
                  : false;

                return (
                  <Link
                    key={href}
                    href={href}
                    className={`relative whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition ${
                      isActive
                        ? "[background:var(--button-primary)] font-semibold text-[var(--button-primary-text)] shadow-sm"
                        : "font-medium text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--text)]"
                    }`}
                  >
                    {label}

                    {showBadge && (
                      <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--danger)] opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--danger)]" />
                      </span>
                    )}
                  </Link>
                );
              },
            )}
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
                  onClick={() =>
                    setIsDropdownOpen((prev) => !prev)
                  }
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
                  <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-[var(--border-strong)] bg-white py-2 shadow-[0_8px_30px_var(--shadow)] dark:bg-[#121218]">
                    <Link
                      href="/profile"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-soft)]"
                    >
                      <UserRound
                        size={17}
                        className="text-[var(--primary)]"
                      />
                      <span>Hồ sơ</span>
                    </Link>

                    <Link
                      href="/friends"
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-soft)]"
                    >
                      <UserPlus
                        size={17}
                        className="text-[var(--primary)]"
                      />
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

      {/* Bottom Icon Navbar - Mobile */}
      <nav
        aria-label="Điều hướng dưới cùng"
        className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 shadow-[0_8px_30px_var(--shadow)] backdrop-blur-xl xl:hidden"
      >
        <div className="flex items-center justify-around">
          {currentNavItems.map(
            ({ href, label, icon: Icon, badgeKey }) => {
              const isActive =
                pathname === href ||
                (href !== "/" && pathname.startsWith(`${href}/`));

              const showBadge = badgeKey
                ? badges[badgeKey]
                : false;

              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  title={label}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-full transition ${
                    isActive
                      ? "[background:var(--button-primary)] text-[var(--button-primary-text)] shadow-[0_0_16px_var(--primary-soft)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary)]"
                  }`}
                >
                  <Icon size={20} />

                  {showBadge && (
                    <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--danger)] opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--danger)]" />
                    </span>
                  )}
                </Link>
              );
            },
          )}
        </div>
      </nav>
    </>
  );
}
