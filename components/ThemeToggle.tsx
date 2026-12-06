"use client";

import { useEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "pulsoicon-react";
import { getTheme, getServerTheme, subscribeTheme, setTheme } from "@/lib/theme";

export default function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  const transitioning = useRef(false);

  useEffect(() => {
    try {
      // Fallback if the early initialization script could not run.
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        const savedDark = savedTheme === "dark";
        if (getTheme() !== savedDark) setTheme(savedDark, false);
      }
    } catch {
      // Theme still works when storage is unavailable.
    }
  }, []);

  const toggleTheme = async (event: MouseEvent<HTMLButtonElement>) => {
    if (transitioning.current) return;

    const root = document.documentElement;
    const next = !getTheme();
    // Button center also works for keyboard activation.
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const applyTheme = () => {
      flushSync(() => setTheme(next));
    };

    transitioning.current = true;
    root.classList.add("theme-transitioning");
    try {
      if (
        typeof document.startViewTransition !== "function" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        applyTheme();
        return;
      }

      const transition = document.startViewTransition(applyTheme);
      try {
        await transition.ready;
        const reveal = root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 450,
            easing: "ease-in-out",
            fill: "both",
            pseudoElement: "::view-transition-new(root)",
          },
        );
        await reveal.finished;
      } catch {
        // A skipped snapshot or unsupported pseudo-element must not block the theme.
        transition.skipTransition();
      }
      await transition.finished;
    } catch {
      if (getTheme() !== next) applyTheme();
    } finally {
      root.classList.remove("theme-transitioning");
      transitioning.current = false;
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
      className="group flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--button-secondary)] text-[var(--text)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)]"
    >
      <Sun
        size={20}
        className="hidden dark:block transition-transform duration-300 group-hover:rotate-45"
      />
      <Moon
        size={20}
        className="dark:hidden transition-transform duration-300 group-hover:-rotate-12"
      />
    </button>
  );
}