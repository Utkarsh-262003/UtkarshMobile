"use client";

import { useId, type ReactNode } from "react";
import { Icon } from "./Icon";
import s from "./Controls.module.css";

/* ---------- Segmented: a row of mutually exclusive buttons ---------- */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  size = "md",
  hideLabel = true,
  className,
}: {
  label: string;
  options: { value: T; label: ReactNode; disabled?: boolean }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
  hideLabel?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={[s.segWrap, className ?? ""].join(" ")}>
      <span id={id} className={hideLabel ? "visually-hidden" : s.groupLabel}>
        {label}
      </span>
      <div role="group" aria-labelledby={id} className={[s.seg, size === "sm" ? s.segSm : ""].join(" ")} style={{ ["--n" as string]: options.length }}>
        {options.map((o) => (
          <button key={String(o.value)} type="button" aria-pressed={o.value === value} disabled={o.disabled} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- ChoiceList: radio group drawn as hairline rows ---------- */
export function ChoiceList<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  columns = 1,
}: {
  legend: ReactNode;
  name: string;
  options: { value: T; title: ReactNode; detail?: ReactNode; aside?: ReactNode; disabled?: boolean; dot?: string }[];
  value: T | null;
  onChange: (v: T) => void;
  columns?: 1 | 2;
}) {
  return (
    <fieldset className={s.choices}>
      <legend className={s.legend}>{legend}</legend>
      <div className={[s.choiceGrid, columns === 2 ? s.two : ""].join(" ")}>
        {options.map((o) => (
          <label key={o.value} className={[s.choice, o.value === value ? s.chosen : "", o.disabled ? s.choiceDisabled : ""].join(" ")}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} disabled={o.disabled} onChange={() => onChange(o.value)} className={s.radio} />
            <span className={s.mark} aria-hidden>
              {o.dot && <i style={{ background: `var(${o.dot})` }} />}
            </span>
            <span className={s.choiceBody}>
              <span className={s.choiceTitle}>{o.title}</span>
              {o.detail && <span className={s.choiceDetail}>{o.detail}</span>}
            </span>
            {o.aside && <span className={s.choiceAside}>{o.aside}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ---------- Toggle: an on/off switch ---------- */
export function Toggle({ label, detail, checked, onChange, disabled }: { label: ReactNode; detail?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className={s.toggleRow}>
      <span className={s.toggleText}>
        <span id={id} className={s.toggleLabel}>
          {label}
        </span>
        {detail && <span className={s.toggleDetail}>{detail}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={id} disabled={disabled} className={s.switch} onClick={() => onChange(!checked)}>
        <span className={s.knob} />
      </button>
    </div>
  );
}

/* ---------- Stepper: numeric minus / value / plus ---------- */
export function Stepper({ label, value, min = 1, max = 5, onChange, unit }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; unit?: (n: number) => string }) {
  return (
    <div className={s.stepper} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
        <Icon name="minus" size={18} />
      </button>
      <output aria-live="polite" className={s.stepValue}>
        {value}
        {unit && <span className={s.stepUnit}> {unit(value)}</span>}
      </output>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}
