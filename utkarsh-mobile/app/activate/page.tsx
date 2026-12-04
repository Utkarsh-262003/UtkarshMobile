import type { Metadata } from "next";
import { Disclosure, PageHeader, Section } from "@/components/ui/Layout";
import { ActivateView } from "@/components/connect/ActivateView";
import s from "@/components/connect/Connect.module.css";

export const metadata: Metadata = { title: "Activate" };

const QUESTIONS = [
  { q: "Where is my SIM number (ICCID)?", a: "On the SIM card itself and on the plastic card it came in. It starts with 89 and has 19 or 20 digits." },
  { q: "Where is my eSIM activation code?", a: "In your order confirmation email, or on the receipt if you bought it in a store. It looks like UM-ESIM-4821-7730." },
  { q: "What do I need to bring my number?", a: "The number, the name of your current carrier, your account number with them and a transfer PIN. Most carriers let you create the PIN in their app." },
  { q: "How long does a number transfer take?", a: "Usually within an hour. Keep your old SIM in your phone until the new line shows signal, so you don't miss calls." },
];

export default function ActivatePage() {
  return (
    <>
      <PageHeader
        station="Get connected · Activate"
        title="Switch on your line."
        lede="SIM card or eSIM, about five minutes start to finish. Keep your number or get a new one, and see your line in your account straight after."
      />
      <Section numeral="I." id="activate" title="Five stops to a working line">
        <ActivateView />
      </Section>
      <Section numeral="II." id="questions" title="Good to know">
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
