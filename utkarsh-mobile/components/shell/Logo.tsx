import s from "./Logo.module.css";

/** Wordmark: an interchange glyph (two routes meeting at a station) + serif name + mono descriptor. */
export function Logo() {
  return (
    <span className={s.logo}>
      <svg className={s.glyph} width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <path d="M2 17h30" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M17 2v30" stroke="var(--wine)" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="17" cy="17" r="8.5" fill="var(--bg)" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="17" cy="17" r="3" fill="var(--wine)" />
      </svg>
      <span className={s.words}>
        <span className={s.name}>Utkarsh</span>
        <span className={s.sub}>Mobile</span>
      </span>
    </span>
  );
}
