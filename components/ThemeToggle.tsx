"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "pulsoicon-react";

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const dark = savedTheme === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
      className="group flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--button-secondary)] text-[var(--text)] transition hover:border-[var(--border-strong)] hover:text-[var(--primary)]"
    >
      {isDark ? (
        <Sun
          size={20}
          className="transition-transform duration-300 group-hover:rotate-45"
        />
      ) : (
        <Moon
          size={20}
          className="transition-transform duration-300 group-hover:-rotate-12"
        />
      )}
    </button>
  );
}