import type { ReactNode } from "react";
import type { CartLine } from "@/lib/types";
import { getPlan } from "@/lib/data/plans";
import { getPhone } from "@/lib/data/phones";
import { cartTotals, money } from "@/lib/pricing";
import { DefinitionRows } from "@/components/ui/Layout";
import { less, SIM_LABEL } from "./helpers";
import s from "./OrderSummary.module.css";

/**
 * Order summary built from cartTotals(): one row per line, savings, devices,
 * estimated tax, due today and the monthly price after that.
 * Used by the cart, the checkout aside, the review step and the receipt.
 */
export function OrderSummary({
  lines,
  autopay,
  title = "Order summary",
  dueLabel = "Due today",
  footer,
  className,
}: {
  lines: CartLine[];
  autopay: boolean;
  title?: string;
  dueLabel?: string;
  footer?: ReactNode;
  className?: string;
}) {
  const t = cartTotals(lines, autopay);
  const q = t.quote;
  const rows: { label: ReactNode; value: ReactNode; muted?: boolean }[] = [{ label: "Plans at list price", value: `${money(q.listTotal)}/mo` }];
  if (q.multiLineSavings > 0) rows.push({ label: `Multi-line savings (${lines.length} lines)`, value: less(q.multiLineSavings), muted: true });
  if (q.autopaySavings > 0) rows.push({ label: "Autopay savings", value: less(q.autopaySavings), muted: true });
  rows.push({ label: "First month of service", value: money(q.monthly) });
  rows.push({ label: "Devices", value: t.devices > 0 ? money(t.devices) : "None" });
  rows.push({ label: "Estimated tax and fees", value: money(t.tax, { cents: true }) });

  return (
    <div className={[s.summary, className ?? ""].join(" ")}>
      <div className={s.head}>
        <h2 className={s.title}>{title}</h2>
        <span className={s.sample}>Sample pricing</span>
      </div>

      <ol className={s.lines} aria-label="Lines in this order">
        {lines.map((l, i) => {
          const plan = getPlan(l.planId);
          const phone = l.phone ? getPhone(l.phone.phoneId) : undefined;
          const lq = q.lines[i];
          return (
            <li key={l.id} className={s.line}>
              <span className={s.ring} style={{ borderColor: `var(--route-${l.planId})` }} aria-hidden />
              <span className={s.lineText}>
                <span className={s.lineName}>
                  Line {i + 1} · {plan.name}
                </span>
                <span className={s.lineMeta}>
                  {phone ? phone.name : "Your own phone"} · {SIM_LABEL[l.sim]}
                  {l.port ? " · keeping number" : ""}
                </span>
              </span>
              <span className={s.linePrice}>
                {lq.price !== lq.list && (
                  <span className={s.list}>
                    <span className="visually-hidden">List price </span>
                    {money(lq.list)}
                  </span>
                )}
                {money(lq.price)}
                <small>/mo</small>
              </span>
            </li>
          );
        })}
      </ol>

      <DefinitionRows rows={rows} total={{ label: dueLabel, value: money(t.dueToday, { cents: true }) }} />

      <p className={s.after}>
        Then <strong className={s.afterNum}>{money(q.monthly)}/mo</strong> plus about {money(t.tax, { cents: true })} estimated tax
        {autopay ? ", paid automatically." : "."}
      </p>

      {footer && <div className={s.footer}>{footer}</div>}
    </div>
  );
}
