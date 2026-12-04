"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { THEME_KEY } from "./theme";
import s from "./ThemeToggle.module.css";

type Theme = "light" | "dark";

export function ThemeToggle({ withLabel = true }: { withLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  const next: Theme = theme === "dark" ? "light" : "dark";
  const flip = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    setTheme(next);
  };
  return (
    <button type="button" className={s.toggle} onClick={flip} aria-label={theme ? `Switch to ${next === "dark" ? "Evening (dark)" : "Daylight (light)"} theme` : "Switch theme"}>
      <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
      {withLabel && <span className={s.text}>{theme === "dark" ? "Daylight" : "Evening"}</span>}
    </button>
  );
}
