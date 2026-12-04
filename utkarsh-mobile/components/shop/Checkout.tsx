"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Address, CartLine, Order } from "@/lib/types";
import { getPlan } from "@/lib/data/plans";
import { getPhone } from "@/lib/data/phones";
import { TEST, formatPhone, onlyDigits } from "@/lib/data/test-values";
import { cartTotals, money } from "@/lib/pricing";
import { checkCard, placeOrder } from "@/lib/actions";
import { useAppState, useHydrated } from "@/lib/store";
import { addDays, firstName, formatDate } from "@/lib/format";
import { DefinitionRows, EmptyState, Section } from "@/components/ui/Layout";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { TextField, TestValue } from "@/components/ui/Field";
import { Badge, Notice } from "@/components/ui/Feedback";
import { Journey } from "@/components/ui/Journey";
import { QrCode } from "@/components/ui/QrCode";
import { OrderSummary } from "./OrderSummary";
import { Hydrating } from "./Bits";
import { SIM_LABEL, STATUS_LABEL, firstIncompletePort, formatCardNumber, formatExpiry, less, statusForLine } from "./helpers";
import s from "./Checkout.module.css";

const STEPS = ["Details", "Delivery", "Payment", "Review"];
const NUMERALS = ["I.", "II.", "III.", "IV."];
const JOURNEY_COLOR = "--route-metro";

type Errors = Partial<Record<string, string>>;
interface CardForm {
  number: string;
  exp: string;
  cvc: string;
  name: string;
}
interface Placed {
  order: Order;
  cardLabel: string;
}

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Checkout: hydration guard → empty state → wizard → receipt.
 * The placed order lives here, above the guards, because placeOrder() empties the cart.
 */
export function Checkout() {
  const state = useAppState();
  const hydrated = useHydrated();
  const [placed, setPlaced] = useState<Placed | null>(null);

  if (placed) return <Receipt order={placed.order} cardLabel={placed.cardLabel} />;

  if (!hydrated) {
    return (
      <div className="wrap">
        <Hydrating label="Loading checkout" />
      </div>
    );
  }

  const lines = state.cart.lines;
  if (!lines.length) {
    return (
      <Section>
        <EmptyState
          title="There's nothing to check out yet."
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
          Your cart is empty. Add a line with a plan, or choose a phone, and come back here to finish.
        </EmptyState>
      </Section>
    );
  }

  const bad = firstIncompletePort(lines);
  if (bad >= 0) {
    return (
      <Section>
        <EmptyState
          title={`Line ${bad + 1} needs its transfer details.`}
          actions={
            <Button href="/cart" icon="arrowLeft">
              Back to cart
            </Button>
          }
        >
          To keep your current number we need the number, your carrier, the account number and the transfer PIN. Add them in your cart, or switch the transfer off.
        </EmptyState>
      </Section>
    );
  }

  return <Wizard onPlaced={setPlaced} />;
}

/* ============================== wizard ============================== */

function Wizard({ onPlaced }: { onPlaced: (p: Placed) => void }) {
  const state = useAppState();
  const { lines, autopay } = state.cart;
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState(() => ({ name: state.user?.name ?? "", email: state.user?.email ?? "" }));
  const [address, setAddress] = useState<Address>(() => ({ name: state.user?.name ?? "", street: "", city: "", state: "", zip: "" }));
  const [card, setCard] = useState<CardForm>({ number: "", exp: "", cvc: "", name: "" });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [declined, setDeclined] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const signedIn = !!state.user;

  const topRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  const timer = useRef<number | null>(null);

  // Move to the top of the wizard and focus the step title whenever the step changes.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    topRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const go = (n: number) => {
    setErrors({});
    setStep(n);
  };

  /* ---------- validation ---------- */
  const validateDetails = (): Errors => {
    const e: Errors = {};
    if (details.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim())) e.email = "Enter an email address like name@example.com.";
    return e;
  };
  const validateAddress = (): Errors => {
    const e: Errors = {};
    if (address.name.trim().length < 2) e.addrName = "Enter the name for delivery.";
    if (address.street.trim().length < 3) e.street = "Enter a street address.";
    if (!address.city.trim()) e.city = "Enter a city.";
    if (!/^[A-Za-z]{2}$/.test(address.state.trim())) e.state = "Use the 2-letter code, like TX.";
    if (!/^\d{5}$/.test(address.zip.trim())) e.zip = "Enter a 5-digit ZIP code.";
    return e;
  };
  const validateCard = (): Errors => {
    const e: Errors = {};
    let res = checkCard(card);
    // A decline only happens when the card is charged (at "Place order"), so let the
    // declined test number through here and still check its expiry and security code.
    if (!res.ok && res.field === "number" && onlyDigits(card.number) === onlyDigits(TEST.declinedCard)) {
      res = checkCard({ ...card, number: TEST.card.number });
    }
    if (!res.ok) e[res.field] = res.message;
    if (card.name.trim().length < 2) e.cardName = "Enter the name on the card.";
    return e;
  };

  const next = (e: FormEvent) => {
    e.preventDefault();
    const found = step === 0 ? validateDetails() : step === 1 ? validateAddress() : step === 2 ? validateCard() : {};
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    if (step === 0 && !address.name) setAddress((a) => ({ ...a, name: details.name.trim() }));
    if (step === 2) setDeclined(null);
    go(step + 1);
  };

  const place = () => {
    if (!terms) {
      setErrors({ terms: "Please accept the terms to place the order." });
      return;
    }
    setErrors({});
    setPlacing(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      const res = placeOrder({
        name: details.name.trim(),
        email: details.email.trim(),
        shipping: { name: address.name.trim(), street: address.street.trim(), city: address.city.trim(), state: address.state.trim().toUpperCase(), zip: address.zip.trim() },
        card: { number: card.number, exp: card.exp, cvc: card.cvc },
      });
      setPlacing(false);
      if (res.ok) {
        const c = checkCard(card);
        onPlaced({ order: res.order, cardLabel: c.ok ? c.label : "Card" });
        return;
      }
      setDeclined(res.message);
      setErrors(res.field ? { [res.field]: res.message } : {});
      setStep(2);
    }, 900);
  };

  /* ---------- test values ---------- */
  const useTestCard = (kind: string) => {
    setCard((c) => ({
      number: kind === "declined" ? TEST.declinedCard : TEST.card.number,
      exp: TEST.card.exp,
      cvc: TEST.card.cvc,
      name: c.name || details.name.trim() || TEST.card.name,
    }));
    setErrors({});
    setDeclined(null);
  };
  const useTestAddress = () => {
    setAddress({ ...TEST.address });
    setErrors({});
  };

  const shipped = lines.map((l, i) => ({ l, i })).filter(({ l }) => l.phone || l.sim === "psim");
  const digital = lines.map((l, i) => ({ l, i })).filter(({ l }) => !l.phone && l.sim === "esim");
  const cardCheck = checkCard({ ...card, number: onlyDigits(card.number) === onlyDigits(TEST.declinedCard) ? TEST.card.number : card.number });
  const last4 = onlyDigits(card.number).slice(-4);
  const cardBrand = cardCheck.ok ? cardCheck.brand : "Card";

  const titles = ["Who is this order for?", "Where should we send it?", "How would you like to pay?", "Check it, then place the order."];
  const intros = [
    "We send the receipt and any eSIM codes to this email.",
    "Phones and SIM cards ship to this address. eSIM lines need nothing in the mail.",
    "This is a sample checkout: no real card is charged. Use a test card below.",
    "Make any last changes. Nothing is charged until you place the order.",
  ];

  return (
    <Section numeral={NUMERALS[step]}>
      <div ref={topRef} className={s.top}>
        <Journey steps={STEPS} current={step} color={JOURNEY_COLOR} label="Checkout progress" />
      </div>

      <div className={s.split}>
        <form className={s.main} onSubmit={step < 3 ? next : (e) => (e.preventDefault(), place())} noValidate>
          <div className={s.stepHead}>
            <p className={s.stepNo}>
              Stop {String(step + 1).padStart(2, "0")} of {STEPS.length} · {STEPS[step]}
            </p>
            <h2 ref={headingRef} tabIndex={-1} className={s.stepTitle}>
              {titles[step]}
            </h2>
            <p className={s.stepIntro}>{intros[step]}</p>
          </div>

          {step === 0 && (
            <div className={s.fields}>
              {signedIn && (
                <Notice tone="neutral" title={`Signed in as ${state.user!.name}.`}>
                  We filled in your details from your account. The new lines join it.
                </Notice>
              )}
              <TextField
                label="Full name"
                autoComplete="name"
                value={details.name}
                onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))}
                error={errors.name}
                testValue={{ value: TEST.account.name, onUse: (v) => setDetails((d) => ({ ...d, name: v })) }}
              />
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                value={details.email}
                onChange={(e) => setDetails((d) => ({ ...d, email: e.target.value }))}
                error={errors.email}
                hint="Receipts and eSIM codes go here (in this demo, nothing is sent)."
                testValue={{ value: TEST.account.email, onUse: (v) => setDetails((d) => ({ ...d, email: v })) }}
              />
              {!signedIn && (
                <p className={s.hintText}>
                  Already with us? <Link href="/sign-in?next=%2Fcheckout">Sign in</Link> and the new lines join your account. Otherwise we create one when you place the order.
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div className={s.fields}>
              <div className={s.shipBlock}>
                <div className={s.shipCol}>
                  <p className={s.shipLabel}>
                    <Icon name="bag" size={16} /> Ships to this address
                  </p>
                  {shipped.length ? (
                    <ul className={s.shipList}>
                      {shipped.map(({ l, i }) => (
                        <li key={l.id}>{shipItem(l, i)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className={s.shipNone}>Nothing. Every line in this order is eSIM.</p>
                  )}
                  {shipped.length > 0 && <p className={s.shipNote}>Delivery in 2–4 business days (sample).</p>}
                </div>
                {digital.length > 0 && (
                  <div className={s.shipCol}>
                    <p className={s.shipLabel}>
                      <Icon name="qr" size={16} /> Nothing to ship
                    </p>
                    <ul className={s.shipList}>
                      {digital.map(({ l, i }) => (
                        <li key={l.id}>
                          Line {i + 1} · {getPlan(l.planId).name}: eSIM, set up from your receipt
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              {!shipped.length && <p className={s.hintText}>We still need your address for the account and the tax estimate.</p>}

              <TestValue prefix="Use test address" values={[{ value: "address", label: `${TEST.address.street}, ${TEST.address.city} ${TEST.address.state} ${TEST.address.zip}` }]} onUse={useTestAddress} />
              <TextField label="Name for delivery" autoComplete="shipping name" value={address.name} onChange={(e) => setAddress((a) => ({ ...a, name: e.target.value }))} error={errors.addrName} />
              <TextField label="Street address" autoComplete="shipping street-address" value={address.street} onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))} error={errors.street} />
              <div className={s.row3}>
                <TextField label="City" autoComplete="shipping address-level2" value={address.city} onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))} error={errors.city} />
                <TextField
                  label="State"
                  autoComplete="shipping address-level1"
                  maxLength={2}
                  value={address.state}
                  onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value.toUpperCase() }))}
                  error={errors.state}
                />
                <TextField label="ZIP" mono inputMode="numeric" autoComplete="shipping postal-code" maxLength={5} value={address.zip} onChange={(e) => setAddress((a) => ({ ...a, zip: onlyDigits(e.target.value) }))} error={errors.zip} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className={s.fields}>
              {declined && (
                <Notice tone="error" title="The card was declined.">
                  {declined}
                </Notice>
              )}
              <TestValue
                prefix="Use test card"
                values={[
                  { value: "ok", label: "4242 4242 4242 4242 · approved" },
                  { value: "declined", label: "4000 0000 0000 0002 · declined" },
                ]}
                onUse={useTestCard}
              />
              <TextField
                label="Card number"
                mono
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 1234 1234 1234"
                value={card.number}
                onChange={(e) => setCard((c) => ({ ...c, number: formatCardNumber(e.target.value) }))}
                error={errors.number}
              />
              <div className={s.row2}>
                <TextField label="Expiry" mono inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" maxLength={5} value={card.exp} onChange={(e) => setCard((c) => ({ ...c, exp: formatExpiry(e.target.value) }))} error={errors.exp} />
                <TextField label="Security code" mono inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" maxLength={4} value={card.cvc} onChange={(e) => setCard((c) => ({ ...c, cvc: onlyDigits(e.target.value) }))} error={errors.cvc} />
              </div>
              <TextField label="Name on card" autoComplete="cc-name" value={card.name} onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))} error={errors.cardName} />
              <p className={s.secure}>
                <Icon name="lock" size={16} />
                {autopay ? "With autopay on, this card also pays each month. You can change that in your account." : "Autopay is off: you will refill each month from your account."}
              </p>
            </div>
          )}

          {step === 3 && (
            <div className={s.review}>
              <ReviewBlock title="Lines" action={<Link href="/cart">Edit in cart</Link>}>
                <ul className={s.reviewLines}>
                  {lines.map((l, i) => (
                    <li key={l.id}>
                      <span className={s.ring} style={{ borderColor: `var(--route-${l.planId})` }} aria-hidden />
                      <span className={s.reviewLineText}>
                        <strong>
                          Line {i + 1} · {getPlan(l.planId).name}
                        </strong>
                        <span>{lineDetail(l)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </ReviewBlock>
              <ReviewBlock title="Contact" action={<EditButton onClick={() => go(0)} label="contact details" />}>
                <p>{details.name}</p>
                <p className={s.muted}>{details.email}</p>
              </ReviewBlock>
              <ReviewBlock title="Delivery" action={<EditButton onClick={() => go(1)} label="delivery address" />}>
                <p>{address.name}</p>
                <p className={s.muted}>
                  {address.street}, {address.city}, {address.state.toUpperCase()} {address.zip}
                </p>
                <p className={s.muted}>{shipped.length ? `${shipped.length} ${shipped.length === 1 ? "item ships" : "items ship"} in 2–4 business days (sample).` : "Nothing ships: every line is eSIM."}</p>
              </ReviewBlock>
              <ReviewBlock title="Payment" action={<EditButton onClick={() => go(2)} label="payment" />}>
                <p>
                  {cardBrand} <span className="mono">•••• {last4}</span> · expires <span className="mono">{card.exp}</span>
                </p>
                <p className={s.muted}>{autopay ? "Autopay on: $2 off each line every month." : "Autopay off."}</p>
              </ReviewBlock>

              <div className={s.mobileTotals}>
                <OrderSummary lines={lines} autopay={autopay} />
              </div>

              <Checkbox checked={terms} onChange={setTerms} error={errors.terms}>
                I agree to the sample terms of service. I understand this is a demo: no card is charged and no real service starts.
              </Checkbox>
            </div>
          )}

          <div className={s.nav}>
            {step === 0 ? (
              <Button href="/cart" variant="quiet" icon="arrowLeft">
                Back to cart
              </Button>
            ) : (
              <Button variant="quiet" icon="arrowLeft" onClick={() => go(step - 1)} disabled={placing}>
                Back
              </Button>
            )}
            {step < 3 ? (
              <Button type="submit" iconEnd="arrowRight">
                Continue
              </Button>
            ) : (
              <Button type="submit" size="lg" iconEnd="arrowRight" loading={placing}>
                {placing ? "Placing order" : `Place order · ${money(cartTotals(lines, autopay).dueToday, { cents: true })}`}
              </Button>
            )}
          </div>
        </form>

        <aside className={`${s.side} ${step === 3 ? s.sideReview : ""}`} aria-label="Order summary">
          <OrderSummary lines={lines} autopay={autopay} footer={<p className={s.sideNote}>Sample checkout. No real payment is taken.</p>} />
        </aside>
      </div>
    </Section>
  );
}

function shipItem(l: CartLine, i: number): string {
  const phone = l.phone ? getPhone(l.phone.phoneId) : undefined;
  if (phone && l.phone) {
    const color = phone.colors.find((c) => c.id === l.phone!.colorId)?.name ?? "";
    return `Line ${i + 1}: ${phone.name}, ${color}, ${l.phone.storageGB} GB${l.sim === "psim" ? ", SIM card in the box" : " (eSIM, no SIM card)"}`;
  }
  return `Line ${i + 1}: SIM card for ${getPlan(l.planId).name}`;
}

function lineDetail(l: CartLine): string {
  const phone = l.phone ? getPhone(l.phone.phoneId) : undefined;
  const device = phone && l.phone ? `${phone.name}, ${phone.colors.find((c) => c.id === l.phone!.colorId)?.name ?? ""}, ${l.phone.storageGB} GB` : "Your own phone";
  const number = l.port ? `keeping ${formatPhone(l.port.number)} from ${l.port.carrier}` : "new number";
  return `${device} · ${SIM_LABEL[l.sim]} · ${number}`;
}

function ReviewBlock({ title, action, children }: { title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className={s.block} aria-label={title}>
      <div className={s.blockHead}>
        <h3 className={s.blockTitle}>{title}</h3>
        <span className={s.blockAction}>{action}</span>
      </div>
      <div className={s.blockBody}>{children}</div>
    </section>
  );
}

function EditButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className={s.edit} onClick={onClick}>
      Edit<span className="visually-hidden"> {label}</span>
    </button>
  );
}

function Checkbox({ checked, onChange, error, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className={`${s.check} ${error ? s.checkBad : ""}`}>
      <input id={id} type="checkbox" className={s.checkInput} checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error || undefined} aria-describedby={error ? `${id}-error` : undefined} />
      <label htmlFor={id} className={s.checkLabel}>
        <span className={s.box} aria-hidden>
          <Icon name="check" size={14} />
        </span>
        <span>{children}</span>
      </label>
      {error && (
        <p className={s.checkError} id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ============================== receipt ============================== */

const ESIM_STEPS = [
  "On the phone for that line, open Settings, then Mobile or Cellular, then Add eSIM.",
  "Choose to use a QR code and scan the code for that line.",
  "Turn the line on. Calls, texts and data start within a few minutes.",
];

function Receipt({ order, cardLabel }: { order: Order; cardLabel: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.closest("section")?.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
  }, []);

  const t = cartTotals(order.lines, order.autopay);
  const rows = order.lines.map((l, i) => ({ l, i, number: order.numbers[i] ?? "", status: statusForLine(l) }));
  const esims = rows.filter((r) => r.l.sim === "esim" && !r.l.port);
  const portedEsims = rows.filter((r) => r.l.sim === "esim" && r.l.port);
  const simCards = rows.filter((r) => r.l.sim === "psim");
  const phones = rows.filter((r) => r.l.phone);
  const a = order.shipping;

  const totalRows: { label: ReactNode; value: ReactNode; muted?: boolean }[] = [{ label: "Plans at list price", value: money(t.quote.listTotal) }];
  if (t.quote.multiLineSavings) totalRows.push({ label: "Multi-line savings", value: less(t.quote.multiLineSavings), muted: true });
  if (t.quote.autopaySavings) totalRows.push({ label: "Autopay savings", value: less(t.quote.autopaySavings), muted: true });
  totalRows.push({ label: "First month of service", value: money(order.totals.monthly) });
  totalRows.push({ label: "Devices", value: order.totals.devices ? money(order.totals.devices) : "None" });
  totalRows.push({ label: "Estimated tax and fees", value: money(order.totals.tax, { cents: true }) });

  return (
    <>
      <Section numeral="I.">
        <div className={s.top}>
          <Journey steps={STEPS} current={STEPS.length} color={JOURNEY_COLOR} label="Checkout progress" />
        </div>
        <div className={s.receiptHead} aria-live="polite">
          <p className={s.stepNo}>
            Order <span className={s.orderId}>{order.id}</span> · {formatDate(order.createdAt)} · sample
          </p>
          <h2 ref={ref} tabIndex={-1} className={s.verdict}>
            You&rsquo;re all set, {firstName(order.shipping.name || "there")}.
          </h2>
          <p className={s.stepIntro}>
            {order.lines.length} {order.lines.length === 1 ? "line is" : "lines are"} on your account. A copy of this receipt goes to {order.email} (in this demo, no email is sent).
          </p>
        </div>

        <div className={s.receiptGrid}>
          <div className={s.receiptMain}>
            <h3 className={s.subTitle}>Your new numbers</h3>
            <ul className={s.numbers}>
              {rows.map(({ l, i, number, status }) => (
                <li key={l.id} className={s.numberRow}>
                  <span className={s.ring} style={{ borderColor: `var(--route-${l.planId})` }} aria-hidden />
                  <span className={s.numberText}>
                    <span className={s.numberLine}>
                      Line {i + 1} · {getPlan(l.planId).name} · {SIM_LABEL[l.sim]}
                    </span>
                    <span className={s.number}>{number}</span>
                    <span className={s.numberNote}>
                      {status === "porting"
                        ? `Moving from ${l.port?.carrier || "your carrier"}, usually within an hour. Keep that line active until then.`
                        : status === "active"
                          ? "Ready now. Scan its eSIM code below to start."
                          : "Activate it when the SIM card arrives."}
                    </span>
                  </span>
                  <Badge tone={STATUS_LABEL[status].tone}>{STATUS_LABEL[status].label}</Badge>
                </li>
              ))}
            </ul>
          </div>

          <div className={s.receiptSide}>
            <h3 className={s.subTitle}>Paid today</h3>
            <DefinitionRows rows={totalRows} total={{ label: "Total paid", value: money(order.totals.dueToday, { cents: true }) }} />
            <p className={s.paidWith}>
              Paid with <span className="mono">{cardLabel}</span>. Then {money(order.totals.monthly)}/mo plus tax from {formatDate(addDays(order.createdAt, 30))}
              {order.autopay ? ", by autopay." : "."}
            </p>
          </div>
        </div>
      </Section>

      {(esims.length > 0 || portedEsims.length > 0) && (
        <Section numeral="II." title="Set up your eSIM" intro="Scan each code with the phone that line belongs to. The codes also wait in your account.">
          <div className={s.esim}>
            <ul className={s.codes}>
              {[...esims, ...portedEsims].map(({ l, i, number }) => (
                <li key={l.id} className={s.code}>
                  <QrCode value={`${TEST.esimCode}:${number}`} size={148} label={`Sample eSIM code for line ${i + 1}`} />
                  <span className={s.codeLine}>
                    Line {i + 1} · {number}
                  </span>
                  <span className={s.codeValue}>{TEST.esimCode}</span>
                  <span className={s.codeSample}>Sample code</span>
                </li>
              ))}
            </ul>
            <ol className={s.steps}>
              {ESIM_STEPS.map((step, n) => (
                <li key={step}>
                  <span className={s.stepNum}>{String(n + 1).padStart(2, "0")}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </Section>
      )}

      {(simCards.length > 0 || phones.length > 0) && (
        <Section numeral={esims.length + portedEsims.length > 0 ? "III." : "II."} title="On its way" intro={`Shipping to ${a.name}, ${a.street}, ${a.city}, ${a.state} ${a.zip}. Delivery in 2–4 business days (sample).`}>
          <div className={s.shipped}>
            <ul className={s.shipList}>
              {rows
                .filter((r) => r.l.phone || r.l.sim === "psim")
                .map(({ l, i }) => (
                <li key={l.id}>{shipItem(l, i)}</li>
              ))}
            </ul>
            {simCards.length > 0 && (
              <div className={s.activate}>
                <p>When the SIM card arrives, put it in the phone and activate it. It takes about five minutes.</p>
                <Button href="/activate" variant="secondary" iconEnd="arrowRight">
                  Activate a SIM card
                </Button>
              </div>
            )}
          </div>
        </Section>
      )}

      <Section tight>
        <div className={s.finish}>
          <Button href="/account" size="lg" iconEnd="arrowRight">
            Go to my account
          </Button>
          <Button href="/phones" variant="quiet" size="lg">
            Keep shopping
          </Button>
        </div>
      </Section>
    </>
  );
}
