"use client";

import { useEffect } from "react";

export default function SakugaToggleLoader() {
  useEffect(() => {
    if (
      customElements.get("sakuga-toggle") ||
      document.querySelector('script[data-sakuga-toggle]')
    ) {
      return;
    }

    const script = document.createElement("script");
    script.src = "/toggle.js";
    script.async = false;
    script.dataset.sakugaToggle = "true";
    script.onerror = () => {
      console.error("Failed to load the Sakuga Toggle script at /toggle.js.");
      script.remove();
    };
    document.head.append(script);
  }, []);

  return null;
}
