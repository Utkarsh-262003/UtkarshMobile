"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Payment } from "@/lib/types";
import { useAppState, useHydrated } from "@/lib/store";
import { refill } from "@/lib/actions";
import { getPlan } from "@/lib/data/plans";
import { money, perLinePrice } from "@/lib/pricing";
import { addDays, formatDate } from "@/lib/format";
import { TEST, formatPhone, onlyDigits } from "@/lib/data/test-values";
import { Button } from "@/components/ui/Button";
import { TestValue, TextField } from "@/components/ui/Field";
import { ChoiceList, Segmented } from "@/components/ui/Controls";
import { Notice, RouteDot } from "@/components/ui/Feedback";
import { DefinitionRows } from "@/components/ui/Layout";
import { Journey } from "@/components/ui/Journey";
import { downloadText, paymentRef, receiptDate, receiptFileName, receiptText } from "./receipt";
import s from "./RefillWizard.module.css";

const STEPS = ["Number", "Amount", "Payment", "Done"];
const PRESETS = [15, 25, 35, 50] as const;
const MIN = 5;
const MAX = 200;

type CardErrors = Partial<Record<"number" | "exp" | "cvc", string>>;

function formatCardNumber(v: string): string {
  return onlyDigits(v)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(v: string, prev: string): string {
  const d = onlyDigits(v).slice(0, 4);
  // Let backspace remove the slash naturally.
  if (v.length < prev.length) return v;
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d.length === 2 ? `${d}/` : d;
}

function parseCustom(v: string): number | null {
  const t = v.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

export function RefillWizard() {
  const params = useSearchParams();
  const fromQuery = params.get("number") ?? "";
  const queryValid = onlyDigits(fromQuery).length === 10;

  const state = useAppState();
  const hydrated = useHydrated();

  const [step, setStep] = useState(() => (queryValid ? 1 : 0));
  const [number, setNumber] = useState(() => (queryValid ? formatPhone(fromQuery) : fromQuery));
  const [numberError, setNumberError] = useState<string | null>(null);

  const [choice, setChoice] = useState<"plan" | "other" | null>(null);
  const [preset, setPreset] = useState<number>(25);
  const [custom, setCustom] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);

  const [cardNumber, setCardNumber] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [payment, setPayment] = useState<Payment | null>(null);

  /* Move focus to the new step's heading when the step changes (never on first load). */
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus();
  }, [step]);

  /* "On the account" only counts once the store is readable and someone is signed in. */
  const digits = onlyDigits(number);
  const signedIn = hydrated && !!state.user;
  const accountLines = signedIn ? state.lines : [];
  const line = accountLines.find((l) => onlyDigits(l.number) === digits);
  const plan = line ? getPlan(line.planId) : null;
  const planPrice = line ? perLinePrice(line.planId, accountLines.length, line.autopay) : 0;

  const mode = line ? (choice ?? "plan") : "other";
  const customValue = custom.trim() ? parseCustom(custom) : null;
  const amount = mode === "plan" ? planPrice : custom.trim() ? (customValue ?? 0) : preset;
  const amountValid = mode === "plan" || !custom.trim() || (customValue !== null && customValue >= MIN && customValue <= MAX);
  const amountLabel = money(amount, { cents: !Number.isInteger(amount) });

  const color = plan ? plan.color : "--route-local";

  function continueFromNumber(e?: FormEvent) {
    e?.preventDefault();
    if (onlyDigits(number).length !== 10) {
      setNumberError("Enter the 10-digit phone number you want to refill, for example (512) 555-0142.");
      return;
    }
    setNumberError(null);
    setNumber(formatPhone(number));
    setStep(1);
  }

  function continueFromAmount(e?: FormEvent) {
    e?.preventDefault();
    if (mode !== "plan" && custom.trim()) {
      if (customValue === null) return setAmountError("Enter an amount in dollars, like 20 or 22.50.");
      if (customValue < MIN || customValue > MAX) return setAmountError(`Choose an amount from ${money(MIN)} to ${money(MAX)}.`);
    }
    setAmountError(null);
    setStep(2);
  }

  function pay(e?: FormEvent) {
    e?.preventDefault();
    setPayError(null);
    setCardErrors({});
    setPaying(true);
    // A short pause so the payment reads as a real step; the sample charge itself is instant.
    window.setTimeout(() => {
      const res = refill({ number, amount, card: { number: cardNumber, exp, cvc } });
      setPaying(false);
      if (res.ok) {
        setPayment(res.payment);
        setStep(3);
        return;
      }
      if (res.field === "phone") {
        setNumberError(res.message);
        setStep(0);
      } else if (res.field) {
        setCardErrors({ [res.field]: res.message });
      } else {
        setPayError(res.message);
      }
    }, 650);
  }

  function applyTestCard(n: string) {
    setCardNumber(formatCardNumber(n));
    if (!exp) setExp(TEST.card.exp);
    if (!cvc) setCvc(TEST.card.cvc);
    setCardErrors({});
    setPayError(null);
  }

  function restart() {
    setStep(0);
    setNumber("");
    setNumberError(null);
    setChoice(null);
    setPreset(25);
    setCustom("");
    setAmountError(null);
    setCardNumber("");
    setExp("");
    setCvc("");
    setCardErrors({});
    setPayError(null);
    setPayment(null);
  }

  const cardLast4 = onlyDigits(cardNumber).length >= 4 ? onlyDigits(cardNumber).slice(-4) : null;

  return (
    <div className={s.wizard}>
      <div className={s.main}>
        <Journey steps={STEPS} current={step} color={color} label="Refill progress" />

        {/* ---------- 1. Number ---------- */}
        {step === 0 && (
          <form className={s.step} onSubmit={continueFromNumber} noValidate>
            <div className={s.stepHead}>
              <p className={s.stepNo}>Step 1 of 3</p>
              <h3 className={s.stepTitle} ref={headingRef} tabIndex={-1}>
                Which number?
              </h3>
              <p className={s.stepText}>Any UtkarshMobile number can be refilled, yours or someone else&rsquo;s. No sign-in needed.</p>
            </div>
            <TextField
              id="refill-number"
              label="Phone number"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(512) 555-0142"
              mono
              value={number}
              onChange={(e) => {
                setNumber(e.target.value);
                setChoice(null);
              }}
              error={numberError}
              testValue={{ value: TEST.phone, onUse: (v) => (setNumber(v), setChoice(null), setNumberError(null)) }}
            />
            {signedIn && accountLines.length > 0 && (
              <div className={s.picks}>
                <p className={s.picksLabel}>Your lines</p>
                <ul className={s.pickList}>
                  {accountLines.map((l, i) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        className={s.pick}
                        aria-pressed={onlyDigits(l.number) === digits}
                        onClick={() => {
                          setNumber(l.number);
                          setChoice(null);
                          setNumberError(null);
                        }}
                      >
                        <RouteDot planId={l.planId} shape="ring" size={14} />
                        <span className={s.pickLabel}>{l.label}</span>
                        <span className={s.pickNumber}>{l.number}</span>
                        <span className={s.pickMeta}>
                          L{i + 1} · {getPlan(l.planId).name}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className={s.nav}>
              <Button variant="quiet" icon="arrowLeft" disabled>
                Back
              </Button>
              <Button id="refill-continue" type="submit" iconEnd="arrowRight">
                Continue
              </Button>
            </div>
          </form>
        )}

        {/* ---------- 2. Amount ---------- */}
        {step === 1 && (
          <form className={s.step} onSubmit={continueFromAmount} noValidate>
            <div className={s.stepHead}>
              <p className={s.stepNo}>Step 2 of 3</p>
              <h3 className={s.stepTitle} ref={headingRef} tabIndex={-1}>
                How much?
              </h3>
              <p className={s.stepText}>
                Refilling <span className={s.mono}>{number}</span>
                {line ? <> · {line.label}</> : null}
              </p>
            </div>

            {!hydrated ? (
              <div className={s.amountPlaceholder} aria-busy="true" />
            ) : (
              <>
                {line && plan && (
                  <ChoiceList
                    legend="Amount"
                    name="refill-amount"
                    value={mode === "plan" ? "plan" : "other"}
                    onChange={(v) => {
                      setChoice(v);
                      setAmountError(null);
                    }}
                    options={[
                      {
                        value: "plan",
                        title: `Your ${plan.name} plan`,
                        detail: `Renews this line for 30 days, to ${formatDate(addDays(line.renewsOn, 30))}${line.status === "suspended" ? ", and turns it back on" : ""}.`,
                        aside: money(planPrice),
                        dot: plan.color,
                      },
                      { value: "other", title: "A different amount", detail: `Any amount from ${money(MIN)} to ${money(MAX)}.` },
                    ]}
                  />
                )}
                {mode === "other" && (
                  <div className={s.amounts}>
                    <Segmented
                      label="Choose an amount"
                      hideLabel={false}
                      options={PRESETS.map((p) => ({ value: p, label: money(p) }))}
                      value={custom.trim() ? -1 : preset}
                      onChange={(v) => {
                        setPreset(v);
                        setCustom("");
                        setAmountError(null);
                      }}
                    />
                    <TextField
                      id="refill-custom"
                      label="Or enter an amount"
                      inputMode="decimal"
                      placeholder="e.g. 20"
                      mono
                      hint={`${money(MIN)} to ${money(MAX)}`}
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                      error={amountError}
                      className={s.customField}
                    />
                  </div>
                )}
              </>
            )}

            <div className={s.nav}>
              <Button variant="quiet" icon="arrowLeft" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button id="refill-continue" type="submit" iconEnd="arrowRight" disabled={!hydrated}>
                {amountValid ? `Continue with ${amountLabel}` : "Continue"}
              </Button>
            </div>
          </form>
        )}

        {/* ---------- 3. Payment ---------- */}
        {step === 2 && (
          <form className={s.step} onSubmit={pay} noValidate>
            <div className={s.stepHead}>
              <p className={s.stepNo}>Step 3 of 3</p>
              <h3 className={s.stepTitle} ref={headingRef} tabIndex={-1}>
                Pay {amountLabel}
              </h3>
              <p className={s.stepText}>Sample payment: use a test card below. Nothing is charged.</p>
            </div>

            <TestValue
              prefix="Use test card"
              values={[
                { value: TEST.card.number, label: "4242 (approved)" },
                { value: TEST.declinedCard, label: "4000…0002 (declined)" },
              ]}
              onUse={applyTestCard}
            />

            <TextField
              id="refill-card"
              label="Card number"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              mono
              value={cardNumber}
              onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
              error={cardErrors.number}
            />
            <div className={s.cardRow}>
              <TextField
                id="refill-exp"
                label="Expiry"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                mono
                maxLength={5}
                value={exp}
                onChange={(e) => setExp(formatExpiry(e.target.value, exp))}
                error={cardErrors.exp}
                testValue={{ value: TEST.card.exp, onUse: setExp }}
              />
              <TextField
                id="refill-cvc"
                label="Security code"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="123"
                mono
                maxLength={4}
                value={cvc}
                onChange={(e) => setCvc(onlyDigits(e.target.value).slice(0, 4))}
                error={cardErrors.cvc}
                testValue={{ value: TEST.card.cvc, onUse: setCvc }}
              />
            </div>
            {payError && <Notice tone="error">{payError}</Notice>}

            <div className={s.nav}>
              <Button variant="quiet" icon="arrowLeft" onClick={() => setStep(1)} disabled={paying}>
                Back
              </Button>
              <Button id="refill-pay" type="submit" icon="lock" loading={paying}>
                {paying ? "Paying…" : `Pay ${amountLabel}`}
              </Button>
            </div>
          </form>
        )}

        {/* ---------- 4. Done ---------- */}
        {step === 3 && payment && (
          <div className={s.step} aria-live="polite">
            <div className={s.stepHead}>
              <p className={s.stepNo}>Receipt</p>
              <h3 className={s.stepTitle} ref={headingRef} tabIndex={-1}>
                Refill paid.
              </h3>
              <p className={s.stepText}>
                {line ? `${line.label} now renews on ${formatDate(line.renewsOn)}.` : `The payment is applied to ${payment.number ?? number}.`}
              </p>
            </div>
            <div className={s.receipt}>
              <p className={s.receiptAmount}>{money(payment.amount, { cents: true })}</p>
              <DefinitionRows
                rows={[
                  { label: "Payment reference", value: paymentRef(payment) },
                  { label: "Number", value: payment.number ?? number },
                  ...(line ? [{ label: "Line", value: `${line.label} · ${getPlan(line.planId).name}` }] : []),
                  { label: "Paid with", value: payment.method },
                  { label: "Date", value: receiptDate(payment.createdAt) },
                  ...(line ? [{ label: "New renewal date", value: formatDate(line.renewsOn) }] : []),
                ]}
                total={{ label: "Amount paid", value: money(payment.amount, { cents: true }) }}
              />
              <div className={s.receiptFoot}>
                <p className={s.sampleNote}>Sample payment from a demo website. No money moved.</p>
                <Button
                  id="refill-download"
                  size="sm"
                  variant="quiet"
                  icon="download"
                  onClick={() =>
                    downloadText(
                      receiptFileName(payment),
                      receiptText(payment, line ? [{ label: "Renews on", value: formatDate(line.renewsOn) }] : []),
                    )
                  }
                >
                  Download
                </Button>
              </div>
            </div>
            <div className={s.doneActions}>
              <Button href="/account" iconEnd="arrowRight">
                Go to my account
              </Button>
              <Button id="refill-again" variant="secondary" icon="refresh" onClick={restart}>
                Refill another number
              </Button>
            </div>
          </div>
        )}
      </div>

      <aside className={s.aside} aria-label="Refill summary">
        <div className={s.summary}>
          <p className={s.summaryHead}>
            <span>Your refill</span>
            <span>Sample</span>
          </p>
          <dl className={s.summaryRows}>
            <div>
              <dt>Number</dt>
              <dd className={s.mono}>{digits.length === 10 ? formatPhone(digits) : <span className={s.empty}>Not chosen yet</span>}</dd>
            </div>
            {line && plan && (
              <div>
                <dt>Line</dt>
                <dd className={s.summaryLine}>
                  <RouteDot planId={line.planId} shape="line" />
                  {line.label} · {plan.name}
                </dd>
              </div>
            )}
            <div>
              <dt>Amount</dt>
              <dd className={s.summaryAmount}>
                {payment ? (
                  money(payment.amount, { cents: !Number.isInteger(payment.amount) })
                ) : step >= 1 && hydrated && amountValid ? (
                  amountLabel
                ) : (
                  <span className={s.empty}>{step >= 1 && hydrated ? "Check the amount" : "Next step"}</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Card</dt>
              <dd className={s.mono}>{payment ? payment.method : step >= 2 && cardLast4 ? `•••• ${cardLast4}` : <span className={s.empty}>At payment</span>}</dd>
            </div>
          </dl>
          <ul className={s.facts}>
            <li>No sign-in needed. Signing in adds your own lines as quick picks.</li>
            <li>A refill on a number that&rsquo;s on your account moves its renewal date 30 days later.</li>
            <li>Test cards only: nothing is charged.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
