const THEME_CHANGE = "share-money:theme-change";

// Static script: runs in the document head, before React hydration.
// Keep the storage key and the root class consistent with setTheme().
export const THEME_INIT_SCRIPT = `
(function () {
  try {
    var savedTheme = localStorage.getItem("theme");
    document.documentElement.classList.toggle("dark", savedTheme === "dark");
  } catch {
    // Storage can be unavailable; leave the default theme intact.
  }
})();
`;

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
