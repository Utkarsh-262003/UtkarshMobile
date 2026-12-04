"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import s from "./Check.module.css";

/**
 * Checkbox pieces the shared kit doesn't have yet (ChoiceList is radio only).
 * CheckList: hairline rows like ChoiceList. Checkbox: a single inline box. Chip: a toggle filter.
 */
export function CheckList<T extends string>({
  legend,
  options,
  values,
  onToggle,
  error,
}: {
  legend: ReactNode;
  options: { value: T; title: ReactNode; detail?: ReactNode }[];
  values: T[];
  onToggle: (v: T) => void;
  error?: string | null;
}) {
  return (
    <fieldset className={s.list} aria-invalid={!!error || undefined}>
      <legend className={s.legend}>{legend}</legend>
      <div className={s.rows}>
        {options.map((o) => {
          const on = values.includes(o.value);
          return (
            <label key={o.value} className={`${s.row} ${on ? s.on : ""}`}>
              <input type="checkbox" className={s.input} checked={on} onChange={() => onToggle(o.value)} />
              <span className={s.box} aria-hidden>
                <Icon name="check" size={14} strokeWidth={2.4} />
              </span>
              <span className={s.body}>
                <span className={s.title}>{o.title}</span>
                {o.detail && <span className={s.detail}>{o.detail}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function Checkbox({ checked, onChange, children, error, id }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; error?: string | null; id?: string }) {
  return (
    <div className={s.single}>
      <label className={`${s.inline} ${checked ? s.on : ""}`}>
        <input id={id} type="checkbox" className={s.input} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error || undefined} />
        <span className={s.box} aria-hidden>
          <Icon name="check" size={14} strokeWidth={2.4} />
        </span>
        <span className={s.inlineText}>{children}</span>
      </label>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Chip({ pressed, onClick, children, dot }: { pressed: boolean; onClick: () => void; children: ReactNode; dot?: "fill" | "ring" }) {
  return (
    <button type="button" className={s.chip} aria-pressed={pressed} onClick={onClick}>
      {dot ? <span className={`${s.chipDot} ${dot === "fill" ? s.chipFill : ""}`} aria-hidden /> : null}
      <span className={s.chipText}>{children}</span>
      {pressed && <Icon name="check" size={14} strokeWidth={2.2} className={s.chipCheck} />}
    </button>
  );
}
