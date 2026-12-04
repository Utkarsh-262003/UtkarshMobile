import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Phone } from "@/lib/types";
import { PHONES, getPhone } from "@/lib/data/phones";
import { money } from "@/lib/pricing";
import { DefinitionRows, PageHeader, Section } from "@/components/ui/Layout";
import { Icon } from "@/components/ui/Icon";
import { PhoneConfigurator } from "@/components/shop/PhoneConfigurator";
import { PhoneTile } from "@/components/shop/PhoneTile";
import s from "./page.module.css";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return PHONES.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const phone = getPhone(id);
  return phone ? { title: phone.name, description: `${phone.name}: ${phone.summary} From ${money(phone.price)} (sample price).` } : { title: "Phone not found" };
}

/** Same brand first, then the nearest price. */
function related(phone: Phone): Phone[] {
  return PHONES.filter((p) => p.id !== phone.id)
    .sort((a, b) => Number(b.brand === phone.brand) - Number(a.brand === phone.brand) || Math.abs(a.price - phone.price) - Math.abs(b.price - phone.price))
    .slice(0, 3);
}

export default async function PhonePage({ params }: Props) {
  const { id } = await params;
  const phone = getPhone(id);
  if (!phone) notFound();

  return (
    <>
      <PageHeader
        station={`Shop · Phones · ${phone.brand}`}
        title={phone.name}
        lede={`${phone.summary} From ${money(phone.price)}, unlocked, with a plan for its line.`}
        aside={
          <Link href="/phones" className={s.back}>
            <Icon name="arrowLeft" size={16} /> All phones
          </Link>
        }
      />

      <Section numeral="I." id="configure" title="Make it yours" intro="Choose a colour and storage, then the plan this phone's line will ride. The summary updates as you go.">
        <PhoneConfigurator phone={phone} />
      </Section>

      <Section numeral="II." id="specs" title="Specifications">
        <div className={s.specs}>
          <DefinitionRows
            rows={[
              { label: "Display", value: phone.screen },
              { label: "Camera", value: phone.camera },
              { label: "Battery", value: phone.battery },
              { label: "Storage", value: phone.storage.map((x) => `${x.gb} GB (${money(x.price)})`).join(" · ") },
              { label: "Colours", value: phone.colors.map((c) => c.name).join(", ") },
              { label: "Network", value: phone.fiveG ? "5G and 4G LTE" : "4G LTE" },
              { label: "SIM", value: phone.esim ? "eSIM or SIM card" : "SIM card" },
            ]}
          />
          <p className={s.note}>Sample specifications and prices for this demo, not an offer.</p>
        </div>
      </Section>

      <Section numeral="III." id="related" title="You might also look at">
        <ul className={s.related}>
          {related(phone).map((p) => (
            <li key={p.id}>
              <PhoneTile phone={p} />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
