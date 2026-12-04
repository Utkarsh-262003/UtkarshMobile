import { Suspense } from "react";
import type { Metadata } from "next";
import { Disclosure, PageHeader, Section } from "@/components/ui/Layout";
import { RefillWizard } from "@/components/account/RefillWizard";
import s from "./page.module.css";

export const metadata: Metadata = { title: "Refill & pay" };

const QUESTIONS = [
  {
    q: "Do I need an account to refill?",
    a: "No. Anyone can pay for any UtkarshMobile number with just the number and a card. Signing in only adds your own lines as quick picks and shows the new renewal date on the receipt.",
  },
  {
    q: "What happens to my renewal date?",
    a: "A refill on a number that's on your account moves its renewal date 30 days later. If the line was suspended, paying turns it back on.",
  },
  {
    q: "Can I refill someone else's number?",
    a: "Yes. Enter their number, pick an amount and pay. They don't need to do anything, and the receipt is yours to keep.",
  },
  {
    q: "Which cards work in this demo?",
    a: "Only test cards. 4242 4242 4242 4242 is approved and 4000 0000 0000 0002 is declined, so you can see both outcomes. Nothing is charged.",
  },
];

export default function RefillPage() {
  return (
    <>
      <PageHeader
        station="Account · Refill & pay"
        title="Refill any number."
        lede="The phone number, an amount and a card. No sign-in needed, and if the number is on your account its plan renews for another 30 days."
      />
      <Section numeral="I." id="refill">
        <Suspense fallback={<div className={s.fallback} aria-busy="true" />}>
          <RefillWizard />
        </Suspense>
      </Section>
      <Section numeral="II." id="questions" title="Good to know">
        <div className={s.faq}>
          {QUESTIONS.map((item) => (
            <Disclosure key={item.q} summary={item.q}>
              <p>{item.a}</p>
            </Disclosure>
          ))}
        </div>
      </Section>
    </>
  );
}
