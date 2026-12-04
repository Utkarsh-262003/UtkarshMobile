import { Suspense } from "react";
import { PageHeader, Section } from "@/components/ui/Layout";
import { Icon } from "@/components/ui/Icon";
import { LifelineFlow, LifelineFlowFromUrl } from "@/components/programs/LifelineFlow";
import { LIFELINE_PROGRAMS } from "@/components/programs/local-data";
import s from "./page.module.css";

export const metadata = { title: "Lifeline" };

const FACTS = [
  { label: "The discount", value: "Up to $9.25 a month off phone service" },
  { label: "Per household", value: "One Lifeline benefit, with one provider" },
  { label: "Who decides", value: "The National Verifier, run by USAC" },
  { label: "Every year", value: "You confirm you still qualify" },
];

export default function LifelinePage() {
  return (
    <>
      <PageHeader
        station="Programs · Lifeline"
        title="Up to $9.25 off, every month."
        lede="Lifeline is a federal program that lowers the cost of phone service for eligible households. Check whether you may qualify, apply in a few minutes, and follow your application on this page."
        aside={
          <nav className={s.jump} aria-label="On this page">
            <a href="#check" className={s.jumpRow}>
              <span className={s.jumpNo}>II.</span>
              <span className={s.jumpText}>Check eligibility</span>
              <Icon name="arrowRight" size={18} />
            </a>
            <a href="#track" className={s.jumpRow}>
              <span className={s.jumpNo}>III.</span>
              <span className={s.jumpText}>Track an application</span>
              <Icon name="arrowRight" size={18} />
            </a>
          </nav>
        }
      />

      <Section numeral="I." id="about" title="What Lifeline is" intro="Lifeline is a federal program that lowers the monthly cost of phone or internet service for households with low incomes. It is run by the Federal Communications Commission (FCC) and administered by the Universal Service Administrative Company (USAC).">
        <div className={s.about}>
          <dl className={s.facts}>
            {FACTS.map((f) => (
              <div key={f.label} className={s.fact}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className={s.who}>
            <p className={s.whoKicker}>Who may qualify</p>
            <p className={s.whoLead}>Your household may qualify if someone in it takes part in:</p>
            <ul className={s.programs}>
              {LIFELINE_PROGRAMS.map((p) => (
                <li key={p.id}>{p.label}</li>
              ))}
            </ul>
            <p className={s.or}>
              <span>or</span>
            </p>
            <p className={s.income}>Your household income is at or below 135% of the federal poverty guidelines.</p>
          </div>
        </div>
      </Section>

      <Suspense fallback={<LifelineFlow />}>
        <LifelineFlowFromUrl />
      </Suspense>
    </>
  );
}
