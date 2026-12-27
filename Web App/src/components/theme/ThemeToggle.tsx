"use client";

import { Moon, Sun } from "lucide-react";
import { persistTheme } from "@/lib/theme";

export function ThemeToggle() {
  function toggleTheme() {
    const current =
      document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    persistTheme(current === "dark" ? "light" : "dark");
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="rounded-xl border border-border bg-card p-2 text-muted transition-colors hover:text-foreground"
      aria-label="Toggle dark and light mode"
    >
      <Sun className="hidden h-5 w-5 dark:block" />
      <Moon className="h-5 w-5 dark:hidden" />
    </button>
  );
}
