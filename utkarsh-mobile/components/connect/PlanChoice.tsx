"use client";

import type { PlanId } from "@/lib/types";
import { PLANS, dataLabel } from "@/lib/data/plans";
import { money } from "@/lib/pricing";
import { ChoiceList } from "@/components/ui/Controls";
import { RouteDot } from "@/components/ui/Feedback";
import s from "./Wizard.module.css";

/** Plans as radio rows: route colour, name, what's included and the list price. */
export function PlanChoice({ value, onChange, name = "plan", legend = "Choose a plan" }: { value: PlanId | null; onChange: (p: PlanId) => void; name?: string; legend?: string }) {
  return (
    <ChoiceList
      legend={legend}
      name={name}
      value={value}
      onChange={onChange}
      options={PLANS.map((p) => ({
        value: p.id,
        title: (
          <span className={s.planTitle}>
            <RouteDot planId={p.id} shape="line" />
            {p.name}
          </span>
        ),
        detail: `${dataLabel(p)} high-speed data${p.hotspotGB ? ` · ${p.hotspotGB} GB hotspot` : ""} · ${p.tagline}`,
        aside: (
          <span className={s.planPrice}>
            {money(p.price)}
            <small>/mo</small>
          </span>
        ),
      }))}
    />
  );
}
