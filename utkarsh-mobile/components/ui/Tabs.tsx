"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import s from "./Tabs.module.css";

/** Accessible tabs (arrow keys move between tabs). Controlled. */
export function Tabs<T extends string>({ label, tabs, value, onChange, children }: { label: string; tabs: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; children: ReactNode }) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className={s.tabs}>
      <div role="tablist" aria-label={label} className={s.list}>
        {tabs.map((t, i) => (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`${id}-tab-${t.value}`}
            aria-selected={t.value === value}
            aria-controls={`${id}-panel`}
            tabIndex={t.value === value ? 0 : -1}
            className={s.tab}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`} className={s.panel}>
        {children}
      </div>
    </div>
  );
}
