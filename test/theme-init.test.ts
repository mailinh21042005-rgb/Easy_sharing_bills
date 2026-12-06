import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { THEME_INIT_SCRIPT } from "../lib/theme";

describe("theme initialization before hydration", () => {
  it.each([
    { savedTheme: "dark", expectedDark: true },
    { savedTheme: "light", expectedDark: false },
    { savedTheme: null, expectedDark: false },
    { savedTheme: "invalid", expectedDark: false },
  ])(
    "restores saved value $savedTheme",
    ({ savedTheme, expectedDark }) => {
      const toggle = vi.fn();
      const getItem = vi.fn(() => savedTheme);
      runInNewContext(THEME_INIT_SCRIPT, {
        document: { documentElement: { classList: { toggle } } },
        localStorage: { getItem },
      });
      expect(getItem).toHaveBeenCalledWith("theme");
      expect(toggle).toHaveBeenCalledWith("dark", expectedDark);
    },
  );

  it("keeps the default theme if storage is unavailable", () => {
    const toggle = vi.fn();
    expect(() => runInNewContext(THEME_INIT_SCRIPT, {
      document: { documentElement: { classList: { toggle } } },
      localStorage: { getItem: () => { throw new Error("storage unavailable"); } },
    })).not.toThrow();
    expect(toggle).not.toHaveBeenCalled();
  });
});
