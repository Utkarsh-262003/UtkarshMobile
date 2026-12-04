"use client";

import { PLANS, dataLabel } from "@/lib/data/plans";
import { MAX_LINES, MULTI_LINE_MIN, money, perLinePrice } from "@/lib/pricing";
import { addLine } from "@/lib/actions";
import { useAppState, useHydrated } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import s from "./PlanCompare.module.css";

/**
 * Every plan side by side. Columns share row tracks (subgrid) so the same fact
 * lines up across plans; below 640px each plan stacks as its own block.
 */
export function PlanCompare() {
  const state = useAppState();
  const hydrated = useHydrated();
  const lines = hydrated ? state.cart.lines : [];
  const full = lines.length >= MAX_LINES;

  return (
    <div className={s.compare}>
      {PLANS.map((p) => {
        const inCart = lines.filter((l) => l.planId === p.id).length;
        return (
          <article key={p.id} className={s.plan} style={{ ["--c" as string]: `var(${p.color})` }} aria-labelledby={`plan-${p.id}`}>
            <header className={s.head}>
              <span className={s.bar} aria-hidden />
              <h3 id={`plan-${p.id}`} className={s.name}>
                {p.name}
              </h3>
              <p className={s.tagline}>{p.tagline}</p>
            </header>

            <div className={s.cell}>
              <p className={s.label}>List price</p>
              <p className={s.price}>
                {money(p.price)}
                <span className={s.per}> per line / mo</span>
              </p>
            </div>

            <dl className={`${s.cell} ${s.deals}`}>
              <div>
                <dt>With {MULTI_LINE_MIN}+ lines</dt>
                <dd>{money(perLinePrice(p.id, MULTI_LINE_MIN))}</dd>
              </div>
              <div>
                <dt>With autopay</dt>
                <dd>{money(perLinePrice(p.id, 1, true))}</dd>
              </div>
              <div className={s.best}>
                <dt>{MULTI_LINE_MIN}+ lines and autopay</dt>
                <dd>{money(perLinePrice(p.id, MULTI_LINE_MIN, true))}</dd>
              </div>
            </dl>

            <div className={s.cell}>
              <p className={s.label}>High-speed data</p>
              <p className={s.fact}>{dataLabel(p)}</p>
            </div>

            <div className={s.cell}>
              <p className={s.label}>Hotspot</p>
              <p className={s.fact}>{p.hotspotGB ? `${p.hotspotGB} GB` : "Not included"}</p>
            </div>

            <div className={s.cell}>
              <p className={s.label}>Includes</p>
              <ul className={s.features}>
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>

            <div className={s.cell}>
              <p className={s.label}>Good to know</p>
              {p.conditions.map((c) => (
                <p key={c} className={s.condition}>
                  {c}
                </p>
              ))}
            </div>

            <div className={`${s.cell} ${s.action}`}>
              <Button variant="secondary" size="sm" icon="plus" onClick={() => addLine(p.id)} disabled={full}>
                Add {/^[AEIOU]/.test(p.name) ? "an" : "a"} {p.name} line
              </Button>
              <p className={s.inCart}>{[hydrated && inCart > 0 ? `${inCart} in your cart` : "", full ? "cart full (5 lines)" : ""].filter(Boolean).join(" · ").replace(/^c/, "C")}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
