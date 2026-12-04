import Link from "next/link";
import { PHONES } from "@/lib/data/phones";
import { EVERY_PLAN } from "@/lib/data/plans";
import { FAQS } from "@/lib/data/faq";
import { money } from "@/lib/pricing";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { LineBuilder } from "@/components/ui/LineBuilder";
import { DeparturesBoard } from "@/components/ui/DeparturesBoard";
import { PhoneArt } from "@/components/ui/PhoneArt";
import { Disclosure, Section } from "@/components/ui/Layout";
import { HomePlans } from "@/components/home/HomePlans";
import { PhoneCheck } from "@/components/home/PhoneCheck";
import { Stations } from "@/components/home/Stations";
import { AskPreview } from "@/components/home/AskPreview";
import s from "./page.module.css";

const FEATURED_PHONES = ["iphone-17", "galaxy-s25", "pixel-9a", "moto-g-power"];

const INDEX = [
  { href: "/refill", title: "Refill & pay", text: "Any number, no sign-in. Just the phone number and a card." },
  { href: "/activate", title: "Activate a SIM", text: "SIM card or eSIM, about five minutes start to finish." },
  { href: "/account", title: "My account", text: "Usage, plan changes, autopay, add-on data and receipts." },
  { href: "/stores", title: "Find a store", text: "Stores and retailers near you that sell, activate and refill." },
];

export default function HomePage() {
  const phones = FEATURED_PHONES.map((id) => PHONES.find((p) => p.id === id)!).filter(Boolean);
  return (
    <>
      {/* Hero: editorial headline + the live line builder */}
      <section className={s.hero} aria-labelledby="hero-title">
        <div className={`wrap ${s.heroGrid}`}>
          <div className={s.heroText}>
            <p className={s.eyebrow}>
              <span className={s.eyebrowDot} aria-hidden />
              Prepaid 5G · No contract · Keep your number
            </p>
            <h1 id="hero-title" className={s.title}>
              Every line gets its own route.
            </h1>
            <p className={s.lede}>
              Give each phone on your account the plan it actually needs. Add a line, change a plan, and watch the monthly total move before you ever reach checkout.
            </p>
            <div className={s.ctas}>
              <Button href="/plans" size="lg" iconEnd="arrowRight">
                See every plan
              </Button>
              <Button href="/bring-your-phone" size="lg" variant="quiet">
                Will my phone work?
              </Button>
            </div>
            <ul className={s.quick}>
              <li>
                <Link href="/activate">
                  <Icon name="sim" size={16} /> Have a SIM? Activate it
                </Link>
              </li>
              <li>
                <Link href="/refill">
                  <Icon name="refresh" size={16} /> Refill a line
                </Link>
              </li>
            </ul>
          </div>
          <div className={s.heroBench}>
            <LineBuilder />
          </div>
        </div>
        <div className={s.everyPlan}>
          <div className={`wrap ${s.everyInner}`}>
            <p className={s.everyLabel}>On every plan</p>
            <ol className={s.everyList}>
              {EVERY_PLAN.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <Section
        numeral="I."
        id="plans"
        title="The plans"
        intro="Unlimited talk and text, Wi-Fi calling and 5G access come with every plan. You only choose how much high-speed data each line needs, and you can mix plans on one account."
        aside={
          <Button href="/plans" variant="quiet" iconEnd="arrowRight">
            Compare every detail
          </Button>
        }
      >
        <HomePlans />
        <p className={s.fine}>Sample prices per line, per month, before taxes and fees. 3 or more lines take $5 off every line; autopay takes $2 off each line.</p>
      </Section>

      <Section numeral="II." id="before" title="Check the board before you switch." intro="Type a ZIP and the board shows what to expect there: network, indoor strength and status. No sign-up, no email.">
        <DeparturesBoard />
        <div className={s.pair}>
          <PhoneCheck />
          <div className={s.pairSide}>
            <h3 className={s.pairTitle}>Already have a SIM?</h3>
            <p className={s.pairText}>Bought a SIM card in a store, or your order just arrived? Activation takes about five minutes and you can bring your number with you.</p>
            <div className={s.pairActions}>
              <Button href="/activate" variant="secondary" iconEnd="arrowRight">
                Activate a SIM
              </Button>
              <Button href="/stores" variant="quiet">
                Find a store
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section numeral="III." id="switch" title="Four stops to switch." intro="Each stop opens the tool that does the job, so nobody gets stranded between pages.">
        <Stations />
      </Section>

      <Section
        numeral="IV."
        id="phones"
        title="A new phone, or yours."
        intro="Most unlocked phones from the last few years work on UtkarshMobile. Or pick something new and we'll ship it with the SIM inside."
        aside={
          <Button href="/phones" variant="quiet" iconEnd="arrowRight">
            Shop all phones
          </Button>
        }
      >
        <ul className={s.phones}>
          {phones.map((p) => (
            <li key={p.id}>
              <Link href={`/phones/${p.id}`} className={s.phone}>
                <span className={s.phoneArt}>
                  <PhoneArt phone={p} size={150} />
                </span>
                <span className={s.brand}>{p.brand}</span>
                <span className={s.phoneName}>{p.name}</span>
                <span className={s.phoneMeta}>
                  {p.screen} · {p.esim ? "eSIM" : "SIM"}
                </span>
                <span className={s.phonePrice}>from {money(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section numeral="V." id="riders" title="Already riding with us?">
        <ul className={s.index}>
          {INDEX.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className={s.indexRow}>
                <span className={s.indexTitle}>{i.title}</span>
                <span className={s.indexText}>{i.text}</span>
                <Icon name="arrowRight" size={22} className={s.indexArrow} />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section numeral="VI." id="programs" title="Programs">
        <div className={s.programs}>
          <article className={s.program}>
            <p className={s.programKicker}>Federal Lifeline program</p>
            <h3 className={s.programTitle}>Up to $9.25 off each month, if you qualify.</h3>
            <p className={s.programText}>
              Households on SNAP, Medicaid, SSI and other programs, or with income at or below 135% of the federal poverty guidelines, may get a monthly discount on phone service.
            </p>
            <div className={s.programActions}>
              <Button href="/lifeline" variant="secondary" iconEnd="arrowRight">
                Check eligibility
              </Button>
              <Link href="/lifeline#track" className={s.textLink}>
                Track an application
              </Link>
            </div>
          </article>
          <article className={s.program}>
            <p className={s.programKicker}>For retailers</p>
            <h3 className={s.programTitle}>Sell UtkarshMobile in your store.</h3>
            <p className={s.programText}>Agents activate customers, sell refills and track commission from one portal. Apply in a few minutes; existing agents sign in below.</p>
            <div className={s.programActions}>
              <Button href="/agents" variant="secondary" iconEnd="arrowRight">
                Become an agent
              </Button>
              <Link href="/agents/portal" className={s.textLink}>
                Agent portal
              </Link>
            </div>
          </article>
        </div>
      </Section>

      <Section numeral="VII." id="ask" title="Ask, and we'll answer." intro="An automated assistant that knows plans, coverage, phones, refills and activation. It tells you when a person would serve you better.">
        <div className={s.askGrid}>
          <AskPreview />
          <div className={s.faq}>
            {FAQS.filter((f) => ["contract", "multi-line", "esim", "over-data"].includes(f.id)).map((f) => (
              <Disclosure key={f.id} summary={f.q}>
                <p>{f.a}</p>
              </Disclosure>
            ))}
            <Link href="/help" className={s.textLink}>
              All questions in the help centre
            </Link>
          </div>
        </div>
      </Section>
    </>
  );
}
