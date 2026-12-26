import { Sun, Moon } from "lucide-react";
import { useTheme } from "../lib/theme";

export default function ThemeToggle() {
  const { dark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={dark ? "Light mode" : "Dark mode"}
      aria-label={
        dark ? "Switch to light mode" : "Switch to dark mode"
      }
      className="theme-toggle"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}