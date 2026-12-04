"use client";

import { useState } from "react";
import type { PlanId } from "@/lib/types";
import { PLANS, dataLabel } from "@/lib/data/plans";
import { AUTOPAY_DISCOUNT, MULTI_LINE_DISCOUNT, MULTI_LINE_MIN, money, perLinePrice } from "@/lib/pricing";
import { addLine } from "@/lib/actions";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Controls";
import s from "./HomePlans.module.css";

/** Plans as a price list ("carte"): dot leaders, route colours, prices that follow the line count. */
export function HomePlans() {
  const [lines, setLines] = useState(1);
  const [autopay, setAutopay] = useState(false);
  const [open, setOpen] = useState<PlanId | null>("metro");

  return (
    <div>
      <div className={s.controls}>
        <div className={s.forLines} role="group" aria-label="Number of lines">
          <span>Priced for</span>
          <span className={s.opts}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={n === lines} onClick={() => setLines(n)} aria-label={`${n} ${n === 1 ? "line" : "lines"}`}>
                {n}
              </button>
            ))}
          </span>
          <span>{lines === 1 ? "line" : "lines"}</span>
          {lines >= MULTI_LINE_MIN && <span className={s.saving}>{money(MULTI_LINE_DISCOUNT)} less per line</span>}
        </div>
        <div className={s.autopay}>
          <Toggle label="With autopay" detail={`${money(AUTOPAY_DISCOUNT)} off each line`} checked={autopay} onChange={setAutopay} />
        </div>
      </div>

      <ul className={s.carte}>
        {PLANS.map((p) => {
          const each = perLinePrice(p.id, lines, autopay);
          const isOpen = open === p.id;
          return (
            <li key={p.id} className={`${s.dish} ${isOpen ? s.open : ""}`}>
              <button type="button" className={s.row} aria-expanded={isOpen} aria-controls={`dish-${p.id}`} onClick={() => setOpen(isOpen ? null : p.id)}>
                <span className={s.swatch} style={{ background: `var(--route-${p.id})` }} aria-hidden />
                <span className={s.name}>{p.name}</span>
                <span className={s.lead} aria-hidden />
                <span className={s.price}>
                  {money(each)}
                  <small> per line</small>
                </span>
              </button>
              <div className={s.desc}>
                <span>
                  {dataLabel(p)} high-speed{p.hotspotGB ? ` · ${p.hotspotGB} GB hotspot` : ""} · {p.tagline}
                </span>
                <span className={s.total}>{lines > 1 ? `${money(each * lines)}/mo for ${lines} lines` : each !== p.price ? `list ${money(p.price)}` : ""}</span>
              </div>
              <div id={`dish-${p.id}`} className={s.more} hidden={!isOpen}>
                <ul className={s.features}>
                  {p.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <div className={s.moreSide}>
                  {p.conditions.map((c) => (
                    <p key={c} className={s.condition}>
                      {c}
                    </p>
                  ))}
                  <Button size="sm" variant="secondary" icon="plus" onClick={() => addLine(p.id)}>
                    Add a {p.name} line
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
