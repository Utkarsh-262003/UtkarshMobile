"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { CartLine, PortIn } from "@/lib/types";
import { PLANS, getPlan } from "@/lib/data/plans";
import { getPhone } from "@/lib/data/phones";
import { FAQS } from "@/lib/data/faq";
import { TEST } from "@/lib/data/test-values";
import { MAX_LINES, money, quote } from "@/lib/pricing";
import { addLine, removeLine, setCartAutopay, updateLine } from "@/lib/actions";
import { useAppState, useHydrated } from "@/lib/store";
import { Disclosure, EmptyState, Section } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Segmented, Toggle } from "@/components/ui/Controls";
import { TextField, TestValue } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Feedback";
import { RouteMap } from "@/components/ui/RouteMap";
import { PhoneArt } from "@/components/ui/PhoneArt";
import { OrderSummary } from "./OrderSummary";
import { Hydrating } from "./Bits";
import { EMPTY_PORT, firstIncompletePort, portErrors } from "./helpers";
import s from "./CartView.module.css";

const PLAN_OPTIONS = PLANS.map((p) => ({ value: p.id, label: p.id === "first" ? "First" : p.name }));
const SIM_OPTIONS = [
  { value: "esim" as const, label: "eSIM" },
  { value: "psim" as const, label: "SIM card" },
];
const CART_FAQ = ["keep-number", "transfer-pin", "esim", "how-long"];

export function CartView() {
  const router = useRouter();
  const state = useAppState();
  const hydrated = useHydrated();
  const [showErrors, setShowErrors] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  // After a blocked "Continue", move focus to the first field that needs attention.
  useEffect(() => {
    if (!attempt) return;
    const el = listRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [attempt]);

  if (!hydrated) {
    return (
      <div className="wrap">
        <Hydrating label="Loading your cart" />
      </div>
    );
  }

  const { lines, autopay } = state.cart;

  if (!lines.length) {
    return (
      <Section>
        <EmptyState
          title="Your cart is empty."
          actions={
            <>
              <Button href="/plans" iconEnd="arrowRight">
                Build your lines
              </Button>
              <Button href="/phones" variant="quiet">
                Shop phones
              </Button>
            </>
          }
        >
          Start with a plan for each line, or choose a phone first. Keeping your own phone? <Link href="/bring-your-phone">Check that it works</Link>.
        </EmptyState>
      </Section>
    );
  }

  const q = quote(
    lines.map((l) => l.planId),
    autopay,
  );
  const full = lines.length >= MAX_LINES;
  const blocked = firstIncompletePort(lines);

  const proceed = () => {
    if (blocked >= 0) {
      setShowErrors(true);
      setAttempt((a) => a + 1);
      return;
    }
    router.push("/checkout");
  };

  return (
    <>
      <Section numeral="I." id="lines" title="Your lines" intro="Change a plan, choose eSIM or a SIM card, and bring your number if you want to keep it. Every change updates the total.">
        <div className={s.split}>
          <div className={s.main}>
            <div className={s.map}>
              <div className={s.mapHead}>
                <span>Your network map</span>
                <span>
                  {lines.length} of {MAX_LINES} lines
                </span>
              </div>
              <div className={s.mapArt}>
                <RouteMap planIds={lines.map((l) => l.planId)} />
              </div>
            </div>

            <ol className={s.lines} ref={listRef}>
              {lines.map((l, i) => (
                <CartLineRow key={l.id} line={l} index={i} price={q.lines[i].price} list={q.lines[i].list} showErrors={showErrors} />
              ))}
            </ol>

            <div className={s.extras}>
              <div className={s.addRow}>
                <Button variant="quiet" icon="plus" onClick={() => addLine("metro")} disabled={full}>
                  Add another line
                </Button>
                <p className={s.note} aria-live="polite">
                  {full ? `${MAX_LINES} lines is the most one order can hold.` : lines.length === 2 ? "A third line takes $5 off every line." : "New lines start on Metro with eSIM. Change them above."}
                </p>
              </div>
              <div className={s.autopay}>
                <Toggle label="Autopay" detail={`$2 off each line every month${q.autopaySavings ? `: saving ${money(q.autopaySavings)}/mo` : ""}. Turn it off any time.`} checked={autopay} onChange={setCartAutopay} />
              </div>
            </div>
          </div>

          <aside className={s.aside} aria-label="Order summary">
            <OrderSummary
              lines={lines}
              autopay={autopay}
              footer={
                <>
                  {showErrors && blocked >= 0 && (
                    <Notice tone="error" title={`Line ${blocked + 1} needs its transfer details.`}>
                      Fill them in, or switch off &ldquo;Keep my current number&rdquo; to get a new number.
                    </Notice>
                  )}
                  <Button size="lg" fullWidth iconEnd="arrowRight" onClick={proceed}>
                    Continue to checkout
                  </Button>
                  <p className={s.fine}>Nothing is charged until you place the order. Sample checkout.</p>
                </>
              }
            />
          </aside>
        </div>
      </Section>

      <Section numeral="II." id="before" title="Good to know">
        <div className={s.faq}>
          {FAQS.filter((f) => CART_FAQ.includes(f.id)).map((f) => (
            <Disclosure key={f.id} summary={f.q}>
              <p>{f.a}</p>
            </Disclosure>
          ))}
        </div>
      </Section>
    </>
  );
}

function CartLineRow({ line, index, price, list, showErrors }: { line: CartLine; index: number; price: number; list: number; showErrors: boolean }) {
  const plan = getPlan(line.planId);
  const phone = line.phone ? getPhone(line.phone.phoneId) : undefined;
  const color = phone && line.phone ? phone.colors.find((c) => c.id === line.phone!.colorId) : undefined;
  const errs = showErrors ? portErrors(line.port) : {};
  const n = index + 1;
  const setPort = (patch: Partial<PortIn>) => updateLine(line.id, { port: { ...(line.port ?? EMPTY_PORT), ...patch } });

  return (
    <li className={s.line} style={{ ["--c" as string]: `var(--route-${line.planId})` }}>
      <div className={s.lineHead}>
        <span className={s.ring} aria-hidden />
        <h3 className={s.lineTitle}>
          Line {n}
          <span className={s.planName}>{plan.name}</span>
        </h3>
        <p className={s.linePrice}>
          {price !== list && (
            <span className={s.listPrice}>
              <span className="visually-hidden">List price </span>
              {money(list)}
            </span>
          )}
          {money(price)}
          <small>/mo</small>
        </p>
        <button type="button" className={s.remove} onClick={() => removeLine(line.id)} aria-label={`Remove line ${n}`}>
          <Icon name="x" size={16} />
          <span className={s.removeText}>Remove</span>
        </button>
      </div>

      <div className={s.controls}>
        <Segmented label="Plan" hideLabel={false} size="sm" value={line.planId} onChange={(v) => updateLine(line.id, { planId: v })} options={PLAN_OPTIONS} className={s.seg} />
        <Segmented label="SIM" hideLabel={false} size="sm" value={line.sim} onChange={(v) => updateLine(line.id, { sim: v })} options={SIM_OPTIONS} className={s.seg} />
      </div>

      <div className={s.device}>
        {phone && line.phone ? (
          <>
            <span className={s.deviceArt}>
              <PhoneArt phone={phone} colorId={line.phone.colorId} size={64} />
            </span>
            <span className={s.deviceText}>
              <Link href={`/phones/${phone.id}`} className={s.deviceName}>
                {phone.name}
              </Link>
              <span className={s.deviceMeta}>
                {color?.name ?? "Colour"} · {line.phone.storageGB} GB · {line.sim === "psim" ? "SIM card in the box" : "eSIM, nothing to insert"}
              </span>
            </span>
            <span className={s.devicePrice}>
              {money(line.phone.price)}
              <small>once</small>
            </span>
          </>
        ) : (
          <>
            <span className={s.deviceIcon} aria-hidden>
              <Icon name="phone" size={22} />
            </span>
            <span className={s.deviceText}>
              <span className={s.deviceName}>Your own phone</span>
              <span className={s.deviceMeta}>
                {line.byodImei ? (
                  <>
                    IMEI <span className="mono">{line.byodImei}</span> · checked
                  </>
                ) : (
                  <>
                    {line.sim === "esim" ? "eSIM: scan a code after checkout." : "SIM card by mail, 2–4 business days (sample)."} <Link href="/bring-your-phone">Check it works</Link>
                  </>
                )}
              </span>
            </span>
          </>
        )}
      </div>

      <div className={s.number}>
        <Toggle
          label="Keep my current number"
          detail={line.port ? "We request the transfer when you place the order." : "Otherwise this line gets a new number."}
          checked={!!line.port}
          onChange={(v) => updateLine(line.id, { port: v ? (line.port ?? EMPTY_PORT) : null })}
        />
        {line.port && (
          <div className={s.port}>
            <TestValue prefix="Use test transfer details" values={[{ value: "all", label: "fill all four" }]} onUse={() => updateLine(line.id, { port: { ...TEST.portIn } })} />
            <div className={s.portGrid}>
              <TextField
                label="Number to keep"
                inputMode="tel"
                autoComplete="tel"
                value={line.port.number}
                onChange={(e) => setPort({ number: e.target.value })}
                error={errs.number}
                testValue={{ value: TEST.portIn.number, onUse: (v) => setPort({ number: v }) }}
              />
              <TextField
                label="Current carrier"
                value={line.port.carrier}
                onChange={(e) => setPort({ carrier: e.target.value })}
                error={errs.carrier}
                testValue={{ value: TEST.portIn.carrier, onUse: (v) => setPort({ carrier: v }) }}
              />
              <TextField
                label="Account number"
                mono
                value={line.port.accountNumber}
                onChange={(e) => setPort({ accountNumber: e.target.value })}
                error={errs.accountNumber}
                testValue={{ value: TEST.portIn.accountNumber, onUse: (v) => setPort({ accountNumber: v }) }}
              />
              <TextField
                label="Transfer PIN"
                mono
                inputMode="numeric"
                maxLength={10}
                value={line.port.pin}
                onChange={(e) => setPort({ pin: e.target.value })}
                error={errs.pin}
                testValue={{ value: TEST.portIn.pin, onUse: (v) => setPort({ pin: v }) }}
              />
            </div>
            <p className={s.note}>Your current carrier gives you the account number and transfer PIN. Keep that line active until we confirm the move.</p>
          </div>
        )}
      </div>
    </li>
  );
}
