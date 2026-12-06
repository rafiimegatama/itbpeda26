"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/** Dark (default identity) ⇄ Light, persisted in localStorage ('eda-theme'). */
export function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = (typeof localStorage !== "undefined" && localStorage.getItem("eda-theme")) as "light" | "dark" | null;
    setTheme(saved === "light" ? "light" : "dark");
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("eda-theme", next); } catch { /* ignore */ }
    if (next === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
  }

  return (
    <button
      onClick={toggle}
      className="rounded-lg p-2 text-muted hover:bg-[var(--background)] hover:text-cloud-white"
      aria-label={`Theme: ${theme}. Switch to ${theme === "dark" ? "light" : "dark"}.`}
      title={`Theme: ${theme}`}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
