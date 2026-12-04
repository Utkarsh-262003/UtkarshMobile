import { Suspense } from "react";
import type { Metadata } from "next";
import { Disclosure, PageHeader, Section } from "@/components/ui/Layout";
import { ByodFromQuery } from "@/components/connect/ByodView";
import s from "@/components/connect/Connect.module.css";

export const metadata: Metadata = { title: "Bring your phone" };

const QUESTIONS = [
  { q: "What is an IMEI?", a: "A 15-digit number that identifies your phone itself, not your SIM or your number. It tells us the model and which features it supports." },
  { q: "What does unlocked mean?", a: "An unlocked phone works with any carrier. Phones bought outright are usually unlocked; phones on a payment plan are often locked until they're paid off. Your current carrier can unlock it for you." },
  { q: "eSIM or SIM card?", a: "eSIM is built into most recent phones: you scan a code and you're connected in minutes, with nothing to mail. A SIM card is the small physical card; we post it and you activate it when it arrives." },
  { q: "Can I keep my number?", a: "Yes. Choose “Transfer my number” when you activate. You'll need the account number and a transfer PIN from your current carrier." },
];

export default function BringYourPhonePage() {
  return (
    <>
      <PageHeader
        station="Get connected · Bring your phone"
        title="Keep your phone. Check it in a minute."
        lede="Most unlocked phones from the last few years work on UtkarshMobile. Find the IMEI, check it here, then choose a plan for it."
      />
      <Section numeral="I." id="check" title="Three stops to check your phone">
        {/* ?imei= is read in the client. The fallback keeps the space without showing a step that might swap. */}
        <Suspense fallback={<div className={s.wizardPlaceholder} aria-hidden />}>
          <ByodFromQuery />
        </Suspense>
      </Section>
      <Section numeral="II." id="questions" title="Before you switch">
        <div className={s.faq}>
          {QUESTIONS.map((x) => (
            <Disclosure key={x.q} summary={x.q}>
              <p>{x.a}</p>
            </Disclosure>
          ))}
        </div>
      </Section>
    </>
  );
}
