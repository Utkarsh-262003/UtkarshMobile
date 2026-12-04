"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Phone, PlanId, SimType } from "@/lib/types";
import { PLANS, dataLabel, getPlan } from "@/lib/data/plans";
import { MAX_LINES, money, perLinePrice } from "@/lib/pricing";
import { addLine } from "@/lib/actions";
import { useAppState, useHydrated } from "@/lib/store";
import { PhoneArt } from "@/components/ui/PhoneArt";
import { ChoiceList } from "@/components/ui/Controls";
import { DefinitionRows } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Feedback";
import { featuredColorId } from "./helpers";
import s from "./PhoneConfigurator.module.css";

/** Colour, storage, plan and SIM for one phone, with a live summary and "Add to cart". */
export function PhoneConfigurator({ phone }: { phone: Phone }) {
  const router = useRouter();
  const state = useAppState();
  const hydrated = useHydrated();
  const [colorId, setColorId] = useState(() => featuredColorId(phone));
  const [storageGB, setStorageGB] = useState(String(phone.storage[0].gb));
  const [planId, setPlanId] = useState<PlanId>("metro");
  const [sim, setSim] = useState<SimType>("psim");

  const cartLines = hydrated ? state.cart.lines.length : 0;
  const autopay = state.cart.autopay;
  const lineNo = cartLines + 1;
  const full = hydrated && cartLines >= MAX_LINES;
  const color = phone.colors.find((c) => c.id === colorId) ?? phone.colors[0];
  const storage = phone.storage.find((x) => String(x.gb) === storageGB) ?? phone.storage[0];
  const plan = getPlan(planId);
  const monthly = perLinePrice(planId, lineNo, autopay);

  const add = () => {
    const id = addLine(planId, { phone: { phoneId: phone.id, colorId: color.id, storageGB: storage.gb, price: storage.price }, sim });
    if (id) router.push("/cart");
  };

  return (
    <div className={s.config}>
      <div className={s.stage}>
        <div className={s.stageInner}>
          <PhoneArt phone={phone} colorId={color.id} size={340} className={s.art} />
          <p className={s.caption} aria-live="polite">
            {phone.name} · {color.name}
          </p>
          <p className={s.illus}>Illustration, not to scale</p>
        </div>
      </div>

      <div className={s.choices}>
        <fieldset className={s.colors}>
          <legend className={s.legend}>
            Colour <span className={s.legendValue}>{color.name}</span>
          </legend>
          <div className={s.swatchRow}>
            {phone.colors.map((c) => (
              <label key={c.id} className={s.swatchOpt}>
                <input type="radio" name={`${phone.id}-colour`} value={c.id} checked={c.id === color.id} onChange={() => setColorId(c.id)} className={s.swatchInput} />
                <span className={s.swatch} style={{ background: c.hex }} aria-hidden />
                <span className={s.swatchName}>{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <ChoiceList
          legend="Storage"
          name={`${phone.id}-storage`}
          value={storageGB}
          onChange={setStorageGB}
          columns={phone.storage.length > 1 ? 2 : 1}
          options={phone.storage.map((x) => ({
            value: String(x.gb),
            title: `${x.gb} GB`,
            detail: x.price === phone.price ? "Included in the starting price" : `${money(x.price - phone.price)} more`,
            aside: money(x.price),
          }))}
        />

        <ChoiceList
          legend={`Plan for this line (line ${lineNo} in your cart)`}
          name={`${phone.id}-plan`}
          value={planId}
          onChange={setPlanId}
          options={PLANS.map((p) => ({
            value: p.id,
            dot: p.color,
            title: p.name,
            detail: `${dataLabel(p)} high-speed data${p.hotspotGB ? ` · ${p.hotspotGB} GB hotspot` : ""}`,
            aside: `${money(perLinePrice(p.id, lineNo, autopay))}/mo`,
          }))}
        />
        <p className={s.planNote}>
          Per-line price as line {lineNo} on your account{autopay ? ", with autopay" : ""}. 3 or more lines take $5 off every line. Sample pricing.
        </p>

        <ChoiceList
          legend="SIM"
          name={`${phone.id}-sim`}
          value={sim}
          onChange={setSim}
          columns={2}
          options={[
            { value: "psim", title: "SIM card", detail: "In the box with your phone" },
            { value: "esim", title: "eSIM", detail: "Scan a code after checkout" },
          ]}
        />

        <div className={s.summary}>
          <p className={s.summaryLabel}>Your selection</p>
          <DefinitionRows
            rows={[
              { label: `${phone.name}, ${storage.gb} GB, ${color.name}`, value: money(storage.price) },
              { label: `${plan.name} plan, first month`, value: money(monthly) },
            ]}
            total={{ label: "Before tax", value: money(storage.price + monthly) }}
          />
          <p className={s.then}>
            Then <strong>{money(monthly)}/mo</strong> for this line. The device is paid once, at checkout.
          </p>
          {full ? (
            <Notice
              tone="warning"
              title="Your cart already has 5 lines."
              action={
                <Button href="/cart" variant="quiet" size="sm">
                  Go to cart
                </Button>
              }
            >
              That is the most one order can hold. Remove a line to add this phone.
            </Notice>
          ) : null}
          <Button size="lg" fullWidth iconEnd="arrowRight" onClick={add} disabled={full}>
            Add to cart
          </Button>
          <p className={s.alt}>
            Already have a phone? <Link href="/bring-your-phone">Check it works</Link> and keep it.
          </p>
        </div>
      </div>
    </div>
  );
}
