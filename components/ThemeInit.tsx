"use client";

import { useLayoutEffect } from "react";

export default function ThemeInit() {
  useLayoutEffect(() => {
    try {
      const savedTheme = localStorage.getItem("theme");

      document.documentElement.classList.toggle(
        "dark",
        savedTheme === "dark"
      );
    } catch {
      // Keep the default theme if storage is unavailable.
    }
  }, []);

  return null;
}