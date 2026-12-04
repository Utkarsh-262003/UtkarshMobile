import { Suspense } from "react";
import { SERVICE_LABEL } from "@/lib/data/stores";
import { PageHeader, Section } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { StoreLocator, StoreLocatorFromUrl } from "@/components/programs/StoreLocator";
import shared from "@/components/programs/Shared.module.css";
import s from "@/components/programs/Stores.module.css";

export const metadata = { title: "Store locator" };

const SERVICE_TEXT: Record<keyof typeof SERVICE_LABEL, string> = {
  phones: "New phones on display, with the SIM set up before you leave.",
  sim: "SIM cards for any plan, and help moving your line to eSIM.",
  refill: "Pay for any UtkarshMobile number with cash or a card.",
  lifeline: "Staff who can walk you through a Lifeline application.",
  repairs: "Screen and battery repairs for most recent phones.",
};

export default function StoresPage() {
  return (
    <>
      <PageHeader
        station="Programs · Store locator"
        title="Find a store near you."
        lede="UtkarshMobile stores and authorized retailers that sell phones and SIM cards, take refills and help with Lifeline. Search by ZIP code or city. Locations are sample data."
      />

      <Section numeral="I." id="find" title="Stores and retailers" intro="Search, then narrow the list by what you need. Hover or tap a store to find it on the map.">
        <Suspense fallback={<StoreLocator />}>
          <StoreLocatorFromUrl />
        </Suspense>
      </Section>

      <Section numeral="II." id="services" title="What each store can do">
        <div className={s.explain}>
          <dl className={s.serviceRows}>
            {(Object.keys(SERVICE_LABEL) as (keyof typeof SERVICE_LABEL)[]).map((k) => (
              <div key={k} className={s.serviceRow}>
                <dt>{SERVICE_LABEL[k]}</dt>
                <dd>{SERVICE_TEXT[k]}</dd>
              </div>
            ))}
          </dl>
          <div className={s.kinds}>
            <div className={s.kindBlock}>
              <p className={s.kindTitle}>
                <span className={`${s.kindDot} ${s.kindFill}`} aria-hidden />
                UtkarshMobile store
              </p>
              <p className={shared.small}>Run by UtkarshMobile, with staff who can look up your account and help with any plan.</p>
            </div>
            <div className={s.kindBlock}>
              <p className={s.kindTitle}>
                <span className={s.kindDot} aria-hidden />
                Authorized retailer
              </p>
              <p className={shared.small}>Independent shops that sell UtkarshMobile as agents. Services vary, so check the list before you go.</p>
              <div>
                <Button href="/agents" variant="quiet" size="sm" iconEnd="arrowRight">
                  Become an agent
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
