import type { ReactNode } from "react";
import s from "./Layout.module.css";

/**
 * Top of every inner page. `station` is the small mono line above the title,
 * written like a transit stop: "Shop · Plans".
 */
export function PageHeader({ station, title, lede, aside, sample = true }: { station: string; title: ReactNode; lede?: ReactNode; aside?: ReactNode; sample?: boolean }) {
  return (
    <header className={s.pageHeader}>
      <div className={`wrap ${s.pageHeaderInner} ${aside ? s.withAside : ""}`}>
        <div className={s.pageHeaderText}>
          <p className={s.station}>
            <span className={s.stationDot} aria-hidden />
            {station}
            {sample && <span className={s.sampleTag}>Sample data</span>}
          </p>
          <h1 className={s.pageTitle}>{title}</h1>
          {lede && <p className={s.lede}>{lede}</p>}
        </div>
        {aside && <div className={s.pageAside}>{aside}</div>}
      </div>
    </header>
  );
}

/** Numbered document section: wine numeral in the margin, serif title, intro. */
export function Section({ numeral, title, intro, children, id, aside, tight }: { numeral?: string; title?: ReactNode; intro?: ReactNode; children: ReactNode; id?: string; aside?: ReactNode; tight?: boolean }) {
  return (
    <section className={`${s.section} ${tight ? s.tight : ""}`} id={id} aria-labelledby={id && title ? `${id}-title` : undefined}>
      <div className={`wrap ${s.sectionGrid} ${numeral ? "" : s.noNumeral}`}>
        {numeral && (
          <div className={s.numeral} aria-hidden>
            {numeral}
          </div>
        )}
        <div className={s.sectionBody}>
          {(title || intro || aside) && (
            <div className={s.sectionHead}>
              <div>
                {title && (
                  <h2 className={s.sectionTitle} id={id ? `${id}-title` : undefined}>
                    {title}
                  </h2>
                )}
                {intro && <p className={s.intro}>{intro}</p>}
              </div>
              {aside && <div className={s.sectionAside}>{aside}</div>}
            </div>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}

/** A hairline-bordered box. Never nest one Panel inside another. */
export function Panel({
  children,
  className,
  as: As = "div",
  tone = "plain",
  id,
  label,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "aside";
  tone?: "plain" | "raised" | "sign";
  id?: string;
  /** aria-label for section/aside panels. */
  label?: string;
}) {
  return (
    <As className={[s.panel, s[tone], className ?? ""].join(" ")} id={id} aria-label={label}>
      {children}
    </As>
  );
}

export function EmptyState({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className={s.empty}>
      <svg className={s.emptyArt} viewBox="0 0 160 48" aria-hidden>
        <path d="M8 24h48l12-12h84" fill="none" stroke="var(--rule)" strokeWidth="4" strokeLinecap="round" />
        <path d="M68 24h84" fill="none" stroke="var(--rule)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 10" />
        <circle cx="8" cy="24" r="6" fill="var(--bg)" stroke="var(--ink)" strokeWidth="2.5" />
        <circle cx="152" cy="12" r="6" fill="var(--bg)" stroke="var(--ink-3)" strokeWidth="2.5" />
      </svg>
      <h2 className={s.emptyTitle}>{title}</h2>
      {children && <div className={s.emptyText}>{children}</div>}
      {actions && <div className={s.emptyActions}>{actions}</div>}
    </div>
  );
}

/** FAQ-style disclosure built on <details>. */
export function Disclosure({ summary, children, defaultOpen, id }: { summary: ReactNode; children: ReactNode; defaultOpen?: boolean; id?: string }) {
  return (
    <details className={s.disclosure} open={defaultOpen} id={id}>
      <summary className={s.summary}>
        <span>{summary}</span>
        <svg className={s.chev} width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </summary>
      <div className={s.disclosureBody}>{children}</div>
    </details>
  );
}

/** Key/value rows for receipts and summaries. */
export function DefinitionRows({ rows, total }: { rows: { label: ReactNode; value: ReactNode; muted?: boolean }[]; total?: { label: ReactNode; value: ReactNode } }) {
  return (
    <dl className={s.rows}>
      {rows.map((r, i) => (
        <div key={i} className={`${s.row} ${r.muted ? s.mutedRow : ""}`}>
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
      {total && (
        <div className={`${s.row} ${s.totalRow}`}>
          <dt>{total.label}</dt>
          <dd>{total.value}</dd>
        </div>
      )}
    </dl>
  );
}
