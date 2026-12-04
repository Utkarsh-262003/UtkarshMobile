"use client";

import s from "./Chips.module.css";

/** A wrapping row of exclusive filter buttons (aria-pressed). Fits 320px where Segmented can't. */
export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={s.wrap} role="group" aria-label={label}>
      <span className={s.label} aria-hidden>
        {label}
      </span>
      <div className={s.chips}>
        {options.map((o) => (
          <button key={o.value} type="button" className={s.chip} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
