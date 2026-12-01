"use client";

import { useEffect, useState } from "react";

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
      aria-label={
        isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
      }
      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--button-secondary)] text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-hover)]"
    >
      {isDark ? "☀️" : "🌙"}
    </button>
  );
}