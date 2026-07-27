/**
 * Light/dark theme, stored per browser and applied as a `.dark` class on
 * <html>. Light is the default: dark is only ever used when the visitor has
 * explicitly chosen it here, so an OS-level dark preference does not decide
 * the product's look for them.
 *
 * The class is set by THEME_INIT_SCRIPT before first paint (see __root.tsx),
 * so nothing renders in the wrong theme and then flips.
 */

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "cc.theme";

/**
 * Runs blocking in <head>. Kept dependency-free and wrapped in try/catch
 * because localStorage throws in some privacy modes, and a theme preference is
 * never worth breaking the page over.
 */
export const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark"){document.documentElement.classList.add("dark")}}catch(e){}})();`;

export function readTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    if (window.localStorage.getItem(THEME_STORAGE_KEY) === "dark") return "dark";
  } catch {
    // Storage unavailable — fall back to the light default.
  }
  return "light";
}

export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Preference simply won't survive a reload.
  }
}
