const THEME_CHANGE = "share-money:theme-change";

export function getTheme() {
  return document.documentElement.classList.contains("dark");
}

export function getServerTheme() {
  return false;
}

export function subscribeTheme(notify: () => void) {
  // Notify synchronously when the toggle commits the new theme.
  window.addEventListener(THEME_CHANGE, notify);
  // Keep consumers in sync if another caller updates the root class.
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  return () => {
    window.removeEventListener(THEME_CHANGE, notify);
    observer.disconnect();
  };
}

export function setTheme(dark: boolean, persist = true) {
  document.documentElement.classList.toggle("dark", dark);
  if (persist) {
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      // Storage access is optional; the current theme still changes.
    }
  }
  window.dispatchEvent(new Event(THEME_CHANGE));
}
