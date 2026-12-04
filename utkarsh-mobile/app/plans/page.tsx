import type { Metadata } from "next";
import Link from "next/link";
import type { PlanId } from "@/lib/types";
import { EVERY_PLAN, PLANS, getPlan } from "@/lib/data/plans";
import { FAQS } from "@/lib/data/faq";
import { AUTOPAY_DISCOUNT, MULTI_LINE_DISCOUNT, MULTI_LINE_MIN, TAX_RATE, money, quote, round2 } from "@/lib/pricing";
import { DefinitionRows, Disclosure, PageHeader, Section } from "@/components/ui/Layout";
import { PlansBuilder } from "@/components/shop/PlansBuilder";
import { PlanCompare } from "@/components/shop/PlanCompare";
import { less } from "@/components/shop/helpers";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Plans",
  description: "Four prepaid 5G plans, one per line. Mix them on one account, save from three lines and with autopay. Sample pricing.",
};

/** The worked example in section III, priced by quote(). */
const EXAMPLE: PlanId[] = ["metro", "express", "local"];

export default function PlansPage() {
  const ex = quote(EXAMPLE, true);
  const exTax = round2(ex.monthly * TAX_RATE);
  const faqs = FAQS.filter((f) => f.category === "Plans & billing");
  const taxPct = `${Math.round(TAX_RATE * 1000) / 10}%`;

  return (
    <>
      <PageHeader
        station="Shop · Plans"
        title="A route for every line."
        lede="Each phone on your account rides the plan it needs. Mix plans freely, save from three lines and again with autopay, and see the total before you reach checkout."
        aside={
          <div className={s.key}>
            <p className={s.keyLabel}>Route key · list price per line</p>
            <ul className={s.keyList}>
              {PLANS.map((p) => (
                <li key={p.id}>
                  <span className={s.keyLine} style={{ background: `var(${p.color})` }} aria-hidden />
                  <span className={s.keyName}>{p.name}</span>
                  <span className={s.keyLead} aria-hidden />
                  <span className={s.keyPrice}>{money(p.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        }
      />

      <Section numeral="I." id="build" title="Build your lines" intro="Pick a plan for each line and watch the routes draw. The total includes every discount you qualify for, before taxes.">
        <PlansBuilder />
      </Section>

      <Section
        numeral="II."
        id="compare"
        title="Every plan, side by side"
        intro="Unlimited talk and text, Wi-Fi calling and 5G access come with all four. What changes is high-speed data, hotspot and a few extras."
      >
        <PlanCompare />
        <p className={s.fine}>Sample prices per line, per month, before taxes and fees. Discounted prices follow the rules in section III.</p>
      </Section>

      <Section numeral="III." id="pricing" title="How pricing works" intro="Three rules, applied line by line. No activation fees, no overage charges.">
        <div className={s.rulesGrid}>
          <ol className={s.rules}>
            <li className={s.rule}>
              <span className={s.ruleNo}>01</span>
              <div>
                <h3 className={s.ruleTitle}>
                  {MULTI_LINE_MIN} lines or more: {money(MULTI_LINE_DISCOUNT)} off every line.
                </h3>
                <p className={s.ruleText}>Every line on the account counts, whatever its plan. A line never drops below $5.</p>
              </div>
            </li>
            <li className={s.rule}>
              <span className={s.ruleNo}>02</span>
              <div>
                <h3 className={s.ruleTitle}>Autopay: {money(AUTOPAY_DISCOUNT)} off each line.</h3>
                <p className={s.ruleText}>Pay automatically from a saved card each month. You can turn it off for any line in your account.</p>
              </div>
            </li>
            <li className={s.rule}>
              <span className={s.ruleNo}>03</span>
              <div>
                <h3 className={s.ruleTitle}>Taxes and fees are estimated up front.</h3>
                <p className={s.ruleText}>
                  Plan prices exclude taxes and fees. We estimate them at {taxPct} of your monthly plan total (a sample rate) and show the figure before you pay.
                </p>
              </div>
            </li>
          </ol>

          <figure className={s.example}>
            <figcaption className={s.exampleHead}>
              <span className={s.exampleLabel}>Worked example</span>
              <span className={s.exampleTitle}>{EXAMPLE.map((id) => getPlan(id).name).join(", ")}, with autopay</span>
            </figcaption>
            <DefinitionRows
              rows={[
                ...ex.lines.map((l, i) => ({ label: `Line ${i + 1}: ${getPlan(l.planId).name}`, value: money(l.list) })),
                { label: `${EXAMPLE.length} lines: ${money(MULTI_LINE_DISCOUNT)} off each`, value: less(ex.multiLineSavings), muted: true },
                { label: `Autopay: ${money(AUTOPAY_DISCOUNT)} off each`, value: less(ex.autopaySavings), muted: true },
              ]}
              total={{ label: "Each month", value: money(ex.monthly) }}
            />
            <p className={s.exampleNote}>
              Plus about {money(exTax, { cents: true })} estimated tax. That is {money(ex.listTotal - ex.monthly)} a month less than the list price. Sample pricing.
            </p>
          </figure>
        </div>

        <div className={s.every}>
          <h3 className={s.everyTitle}>On every plan</h3>
          <ul className={s.everyList}>
            {EVERY_PLAN.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section numeral="IV." id="faq" title="Plans and billing, answered">
        <div className={s.faq}>
          {faqs.map((f) => (
            <Disclosure key={f.id} summary={f.q}>
              <p>{f.a}</p>
              {f.link && f.link.href !== "/plans" && (
                <p className={s.faqLink}>
                  <Link href={f.link.href}>{f.link.label}</Link>
                </p>
              )}
            </Disclosure>
          ))}
        </div>
        <p className={s.more}>
          More questions? <Link href="/help">Visit the help centre</Link>.
        </p>
      </Section>
    </>
  );
}
