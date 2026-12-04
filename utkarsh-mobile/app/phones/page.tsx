import type { Metadata } from "next";
import { PHONES } from "@/lib/data/phones";
import { money } from "@/lib/pricing";
import { PageHeader, Section } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { PhoneCatalog } from "@/components/shop/PhoneCatalog";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "Phones",
  description: "Unlocked 5G phones with eSIM, sold with a plan for their line. Or bring the phone you have. Sample prices.",
};

export default function PhonesPage() {
  const prices = PHONES.map((p) => p.price);
  const brands = new Set(PHONES.map((p) => p.brand)).size;
  return (
    <>
      <PageHeader
        station="Shop · Phones"
        title="New phones, priced plainly."
        lede="Every phone here is unlocked, 5G and ready for eSIM. Choose one, give its line a plan, and it ships with a SIM card in the box."
        aside={
          <dl className={s.facts}>
            <div>
              <dt>Phones</dt>
              <dd>{PHONES.length}</dd>
            </div>
            <div>
              <dt>Brands</dt>
              <dd>{brands}</dd>
            </div>
            <div>
              <dt>Price range</dt>
              <dd>
                {money(Math.min(...prices))}–{money(Math.max(...prices))}
              </dd>
            </div>
          </dl>
        }
      />

      <Section numeral="I." id="catalogue" title="The line-up" intro="Filter by brand or price. Each phone opens its own page where you pick colour, storage and the plan for its line.">
        <PhoneCatalog />
      </Section>

      <Section numeral="II." id="byod" title="Or keep the phone you have.">
        <div className={s.band}>
          <div className={s.bandText}>
            <p className={s.bandLead}>Most unlocked phones from the last few years work on UtkarshMobile. Dial *#06# to show your IMEI, enter it, and you will know in seconds.</p>
            <ul className={s.bandList}>
              <li>Instant compatibility check, no sign-up</li>
              <li>eSIM in minutes or a SIM card by mail</li>
              <li>Keep your number; we handle the transfer</li>
            </ul>
          </div>
          <div className={s.bandActions}>
            <Button href="/bring-your-phone" iconEnd="arrowRight">
              Check my phone
            </Button>
            <Button href="/plans" variant="quiet">
              See plans
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
