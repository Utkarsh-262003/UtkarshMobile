import Link from "next/link";
import { PageHeader, Section } from "@/components/ui/Layout";
import { Icon, type IconName } from "@/components/ui/Icon";
import { HelpCentre } from "@/components/programs/HelpCentre";
import { ContactForm } from "@/components/programs/ContactForm";
import shared from "@/components/programs/Shared.module.css";

export const metadata = { title: "Help centre" };

const TOOLS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/coverage", icon: "signal", title: "Coverage", text: "Check 5G and LTE at a ZIP code." },
  { href: "/bring-your-phone", icon: "phone", title: "Phone check", text: "See if your phone works, by IMEI." },
  { href: "/activate", icon: "sim", title: "Activate", text: "Turn on a SIM card or eSIM." },
  { href: "/refill", icon: "refresh", title: "Refill", text: "Pay for any number, no sign-in." },
  { href: "/stores", icon: "store", title: "Stores", text: "Find a store or retailer near you." },
];

export default function HelpPage() {
  return (
    <>
      <PageHeader
        station="Help · Help centre"
        title="How can we help?"
        lede="Search the questions people ask most, use a self-service tool, or send us a message. Answers are written for this demo and describe sample plans and prices."
      />

      <Section numeral="I." id="faq" title="Find an answer" intro="Type a few words. Results update as you type, grouped by topic.">
        <HelpCentre />
      </Section>

      <Section numeral="II." id="tools" title="Do it yourself" intro="Most things take a few minutes and don't need an account.">
        <ul className={shared.tools} style={{ ["--cols" as string]: 5 }}>
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className={shared.tool}>
                <span className={shared.toolIcon} aria-hidden>
                  <Icon name={t.icon} size={20} />
                </span>
                <span className={shared.toolTitle}>
                  {t.title} <Icon name="arrowRight" size={20} />
                </span>
                <span className={shared.toolText}>{t.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section numeral="III." id="contact" title="Contact us" intro="Send a message and we'll reply by email. Keep the reference you get: it helps us find your message quickly.">
        <ContactForm />
      </Section>
    </>
  );
}
