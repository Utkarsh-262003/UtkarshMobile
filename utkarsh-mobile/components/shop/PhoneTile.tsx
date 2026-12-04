import Link from "next/link";
import type { Phone } from "@/lib/types";
import { money } from "@/lib/pricing";
import { PhoneArt } from "@/components/ui/PhoneArt";
import { Swatches } from "./Bits";
import { featuredColorId } from "./helpers";
import s from "./PhoneTile.module.css";

/** A compact phone tile (used for related phones). Server-safe. */
export function PhoneTile({ phone }: { phone: Phone }) {
  return (
    <Link href={`/phones/${phone.id}`} className={s.tile}>
      <span className={s.art}>
        <PhoneArt phone={phone} colorId={featuredColorId(phone)} size={140} />
      </span>
      <span className={s.brand}>{phone.brand}</span>
      <span className={s.name}>{phone.name}</span>
      <span className={s.meta}>
        {phone.screen} · {phone.camera}
      </span>
      <span className={s.foot}>
        <Swatches phone={phone} size="sm" />
        <span className={s.price}>from {money(phone.price)}</span>
      </span>
    </Link>
  );
}
