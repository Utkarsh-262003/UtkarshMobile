import Link from "next/link";
import { quote, money } from "@/lib/pricing";
import { getPlan } from "@/lib/data/plans";
import { PageHeader, Section } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { AgentApply } from "@/components/programs/AgentApply";
import shared from "@/components/programs/Shared.module.css";
import s from "./page.module.css";

export const metadata = { title: "Become an agent" };

const ROLES: { icon: IconName; title: string; text: string }[] = [
  { icon: "sim", title: "Activate customers", text: "Set up SIM cards and eSIMs at your counter, bring numbers over from other carriers, and check a phone by IMEI before it leaves the store." },
  { icon: "card", title: "Sell plans and refills", text: "Sell any of the four plans, mix plans on one account, and take refill payments for any UtkarshMobile number." },
  { icon: "briefcase", title: "Earn commission per line", text: "Every line you sell earns commission. Record the sale in the portal and your totals update as you go." },
];

export default function AgentsPage() {
  // Worked example of the sample commission rule used by the portal.
  const exampleLines = 2;
  const examplePlan = getPlan("metro");
  const exampleMonthly = quote(Array(exampleLines).fill(examplePlan.id), true).monthly;
  const exampleCommission = exampleLines * 10 + Math.round(exampleMonthly * 0.1);

  return (
    <>
      <PageHeader
        station="Programs · Agents"
        title="Your counter, our network."
        lede="Independent stores and retailers can become UtkarshMobile agents: activate customers, sell plans and refills, and follow commission from one portal."
      />

      <div className={s.band}>
        <div className={`wrap ${s.bandInner}`}>
          <p className={s.bandText}>
            <span className={s.bandDot} aria-hidden />
            Already an agent?
          </p>
          <Link href="/agents/portal" className={s.bandLink}>
            Sign in to the portal <Icon name="arrowRight" size={16} />
          </Link>
        </div>
      </div>

      <Section numeral="I." id="what" title="What agents do" intro="Agents are the stores where people buy a SIM, switch carriers and pay their bill in person. The portal keeps the paperwork short.">
        <ol className={s.roles}>
          {ROLES.map((r, i) => (
            <li key={r.title} className={s.role}>
              <span className={s.roleNo}>{String(i + 1).padStart(2, "0")}</span>
              <span className={s.roleIcon} aria-hidden>
                <Icon name={r.icon} size={20} />
              </span>
              <h3 className={s.roleTitle}>{r.title}</h3>
              <p className={s.roleText}>{r.text}</p>
            </li>
          ))}
        </ol>

        <div className={s.rule}>
          <div className={s.ruleText}>
            <p className={shared.kicker}>Commission in this demo</p>
            <p className={s.ruleTitle}>$10 per line, plus 10% of the monthly plan price.</p>
            <p className={shared.small}>
              Commission figures shown in the portal are sample data, worked out with this rule at autopay prices. They are not an offer and not real earnings.
            </p>
          </div>
          <dl className={s.example} aria-label="Worked example">
            <div>
              <dt>Example sale</dt>
              <dd>
                {exampleLines} {examplePlan.name} lines
              </dd>
            </div>
            <div>
              <dt>Monthly, with autopay</dt>
              <dd>{money(exampleMonthly)}</dd>
            </div>
            <div>
              <dt>
                $10 × {exampleLines} + 10% of {money(exampleMonthly)}
              </dt>
              <dd className={s.exampleTotal}>{money(exampleCommission)}</dd>
            </div>
          </dl>
        </div>
      </Section>

      <Section numeral="II." id="apply" title="Apply to become an agent" intro="Tell us about your store. We'll send an agent ID and PIN once your application is approved.">
        <div className={shared.split}>
          <div className={shared.main}>
            <AgentApply />
          </div>
          <aside className={shared.aside} aria-label="After you apply">
            <p className={shared.label}>After you apply</p>
            <ol className={shared.stations}>
              <li>
                <span className={shared.stationTitle}>We review your application</span>
                <span className={shared.stationText}>We check your business details and may call the contact you give us.</span>
              </li>
              <li>
                <span className={shared.stationTitle}>You get an agent ID and PIN</span>
                <span className={shared.stationText}>They arrive by email with a short guide to the portal.</span>
              </li>
              <li>
                <span className={shared.stationTitle}>Record your first sale</span>
                <span className={shared.stationText}>Sign in to the portal, record sales and follow commission.</span>
              </li>
            </ol>
            <div className={s.asideCta}>
              <p className={shared.small}>Want to see the portal first? It works with the test agent.</p>
              <Button href="/agents/portal" variant="quiet" iconEnd="arrowRight">
                Open the agent portal
              </Button>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
