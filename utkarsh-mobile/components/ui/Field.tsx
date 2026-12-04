"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import s from "./Field.module.css";

interface FieldChrome {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  /** Renders "Use test value: X" under the field. */
  testValue?: { value: string; onUse: (value: string) => void; label?: string };
  /** Visually hide the label (it stays available to screen readers). */
  hideLabel?: boolean;
  mono?: boolean;
  className?: string;
}

function Chrome({ id, label, hint, error, testValue, hideLabel, className, children }: FieldChrome & { id: string; children: ReactNode }) {
  return (
    <div className={[s.field, error ? s.hasError : "", className ?? ""].join(" ")}>
      <label htmlFor={id} className={hideLabel ? "visually-hidden" : s.label}>
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className={s.hint} id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className={s.error} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {testValue && <TestValue values={[{ value: testValue.value, label: testValue.label }]} onUse={testValue.onUse} />}
    </div>
  );
}

export type TextFieldProps = FieldChrome & Omit<InputHTMLAttributes<HTMLInputElement>, "className">;

export function TextField({ label, hint, error, testValue, hideLabel, mono, className, id: idProp, ...input }: TextFieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <Chrome id={id} label={label} hint={hint} error={error} testValue={testValue} hideLabel={hideLabel} className={className}>
      <input id={id} className={[s.input, mono ? s.mono : ""].join(" ")} aria-invalid={!!error || undefined} aria-describedby={describedBy} {...input} />
    </Chrome>
  );
}

export type SelectFieldProps = FieldChrome & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & { options: { value: string; label: string }[] };

export function SelectField({ label, hint, error, testValue, hideLabel, className, options, id: idProp, ...select }: SelectFieldProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Chrome id={id} label={label} hint={hint} error={error} testValue={testValue} hideLabel={hideLabel} className={className}>
      <div className={s.selectWrap}>
        <select id={id} className={s.input} aria-invalid={!!error || undefined} {...select}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg className={s.caret} width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
    </Chrome>
  );
}

export type TextAreaProps = FieldChrome & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">;

export function TextArea({ label, hint, error, testValue, hideLabel, className, id: idProp, ...area }: TextAreaProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Chrome id={id} label={label} hint={hint} error={error} testValue={testValue} hideLabel={hideLabel} className={className}>
      <textarea id={id} className={[s.input, s.area].join(" ")} aria-invalid={!!error || undefined} {...area} />
    </Chrome>
  );
}

/** "Use test value: 78701 · 59330" — one-click demo values so no flow gets stuck. */
export function TestValue({ values, onUse, prefix = "Use test value" }: { values: { value: string; label?: string }[]; onUse: (value: string) => void; prefix?: string }) {
  return (
    <p className={s.test}>
      <span>{prefix}:</span>
      {values.map((v, i) => (
        <span key={v.value + i} className={s.testItem}>
          <button type="button" className={s.testBtn} onClick={() => onUse(v.value)}>
            {v.label ?? v.value}
          </button>
        </span>
      ))}
    </p>
  );
}
