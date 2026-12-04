"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PlanId } from "@/lib/types";
import { PLANS, getPlan } from "@/lib/data/plans";
import { MAX_LINES, MULTI_LINE_DISCOUNT, MULTI_LINE_MIN, money, quote } from "@/lib/pricing";
import { setCartPlans } from "@/lib/actions";
import { RouteMap } from "./RouteMap";
import { Segmented, Toggle } from "./Controls";
import { Button } from "./Button";
import { Icon } from "./Icon";
import s from "./LineBuilder.module.css";

/**
 * The signature widget: pick a plan per line, watch routes draw and the total move.
 * "Add to cart" replaces the cart's plans with these lines and goes to /cart.
 */
export function LineBuilder({ initialPlans = ["metro", "express"], initialAutopay = true, compact = false }: { initialPlans?: PlanId[]; initialAutopay?: boolean; compact?: boolean }) {
  const router = useRouter();
  const [plans, setPlans] = useState<PlanId[]>(initialPlans.length ? initialPlans.slice(0, MAX_LINES) : ["metro"]);
  const [autopay, setAutopay] = useState(initialAutopay);
  const q = quote(plans, autopay);
  const lineWord = plans.length === 1 ? "line" : "lines";

  const setPlan = (i: number, p: PlanId) => setPlans((prev) => prev.map((x, j) => (j === i ? p : x)));
  const remove = (i: number) => setPlans((prev) => (prev.length > 1 ? prev.filter((_, j) => j !== i) : prev));
  const add = () => setPlans((prev) => (prev.length < MAX_LINES ? [...prev, "local"] : prev));

  return (
    <div className={`${s.bench} ${compact ? s.compact : ""}`}>
      <div className={s.head}>
        <span>Your network map</span>
        <span>Sample pricing</span>
      </div>
      <div className={s.mapWrap}>
        <RouteMap planIds={plans} />
      </div>
      <ul className={s.rows} aria-label="Lines">
        {plans.map((p, i) => (
          <li key={i} className={s.row}>
            <span className={s.ln}>
              <span className={s.ring} style={{ borderColor: `var(--route-${p})` }} aria-hidden />
              Line {i + 1}
            </span>
            <Segmented
              label={`Plan for line ${i + 1}`}
              size="sm"
              value={p}
              onChange={(v) => setPlan(i, v)}
              options={PLANS.map((pl) => ({ value: pl.id, label: pl.id === "first" ? "First" : pl.name }))}
              className={s.seg}
            />
            <button type="button" className={s.rm} onClick={() => remove(i)} disabled={plans.length === 1} aria-label={`Remove line ${i + 1}`}>
              <Icon name="x" size={16} />
            </button>
          </li>
        ))}
      </ul>
      <div className={s.foot}>
        <div className={s.addCol}>
          <Button variant="quiet" size="sm" icon="plus" onClick={add} disabled={plans.length >= MAX_LINES}>
            Add a line
          </Button>
          <p className={s.note} aria-live="polite">
            {q.multiLineSavings > 0
              ? `${plans.length} lines: saving ${money(q.multiLineSavings)}/mo`
              : `${MULTI_LINE_MIN}+ lines: ${money(MULTI_LINE_DISCOUNT)} off every line`}
            {plans.length >= MAX_LINES ? " · 5 lines max" : ""}
          </p>
        </div>
        <div className={s.totalCol}>
          <p className={s.total} aria-live="polite">
            <span className={s.totalNum}>{money(q.monthly)}</span>
            <span className={s.per}>/mo</span>
          </p>
          <p className={s.note}>
            {plans.map((p) => getPlan(p).name).join(" + ")} · before taxes
          </p>
        </div>
      </div>
      <div className={s.actions}>
        <Toggle label="Autopay" detail={`$2 off each line${q.autopaySavings ? ` · saving ${money(q.autopaySavings)}/mo` : ""}`} checked={autopay} onChange={setAutopay} />
        <Button
          iconEnd="arrowRight"
          onClick={() => {
            setCartPlans(plans, autopay);
            router.push("/cart");
          }}
        >
          Add {plans.length} {lineWord} to cart
        </Button>
      </div>
    </div>
  );
}
