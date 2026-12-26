import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

const STORAGE_KEY = "consult-theme";
const THEME_EVENT = "consult-theme-change";

let preference: Theme | null = null;

function systemTheme(): Theme {
  return window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches
    ? "dark"
    : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute(
    "data-theme",
    theme
  );

  window.dispatchEvent(new Event(THEME_EVENT));
}

export function initializeTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved === "light" || saved === "dark") {
      preference = saved;
    }
  } catch {
    // Storage may be unavailable.
  }

  applyTheme(preference ?? systemTheme());

  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
      if (preference === null) {
        applyTheme(systemTheme());
      }
    });
}

function getTheme(): Theme {
  return document.documentElement.dataset.theme === "dark"
    ? "dark"
    : "light";
}

export function setTheme(theme: Theme) {
  preference = theme;

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Theme still works without localStorage.
  }

  applyTheme(theme);
}

function subscribe(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);

  return () =>
    window.removeEventListener(THEME_EVENT, callback);
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribe,
    getTheme,
    () => "light"
  );

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  return {
    theme,
    dark: theme === "dark",
    toggleTheme,
  };
}