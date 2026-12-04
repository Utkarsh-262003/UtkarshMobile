"use client";

import Link from "next/link";
import { useState } from "react";
import type { AccountLine, Activation, PlanId, PortIn, SimType } from "@/lib/types";
import { checkImei, type DeviceCheck } from "@/lib/data/devices";
import { getPlan } from "@/lib/data/plans";
import { TEST, formatPhone, onlyDigits } from "@/lib/data/test-values";
import { money } from "@/lib/pricing";
import { activateSim, signInDemo, validIccid } from "@/lib/actions";
import { ref, useAppState, useHydrated } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { ChoiceList } from "@/components/ui/Controls";
import { TestValue, TextField } from "@/components/ui/Field";
import { Badge, Notice, RouteDot } from "@/components/ui/Feedback";
import { Journey } from "@/components/ui/Journey";
import { DefinitionRows, Panel } from "@/components/ui/Layout";
import { QrCode } from "@/components/ui/QrCode";
import { ImeiResult } from "./ImeiResult";
import { IMEI_ERROR_TESTS, IMEI_TESTS } from "./imei";
import { PlanChoice } from "./PlanChoice";
import { StepHead, WizardNav, useStepFocus } from "./Wizard";
import w from "./Wizard.module.css";
import s from "./Activate.module.css";

const STEPS = ["SIM", "Phone", "Plan", "Number", "Done"];
const TOTAL = 5;
const ESIM_CODE = /^UM-ESIM-\d{4}-\d{4}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IMEI_INPUT = "activate-imei";

type PortField = keyof PortIn;
type Errors = Partial<Record<PortField | "zip" | "name" | "email", string>>;

interface Done {
  line: AccountLine;
  activation: Activation;
  reference: string;
  code?: string;
  device: DeviceCheck;
  carrier?: string;
  email: string;
}

const EMPTY_PORT: PortIn = { number: "", carrier: "", accountNumber: "", pin: "" };

/** What stops a phone at the Phone step. Limited phones are allowed on a SIM card. */
function blockFor(d: DeviceCheck, sim: SimType): "incompatible" | "locked" | "esim" | null {
  if (d.verdict === "incompatible") return "incompatible";
  if (d.verdict === "locked") return "locked";
  if (sim === "esim" && !d.esim) return "esim";
  return null;
}

export function ActivateView() {
  const state = useAppState();
  const hydrated = useHydrated();
  const [step, setStep] = useState(0);
  const { topRef, headRef } = useStepFocus(step);

  // I. SIM
  const [sim, setSim] = useState<SimType>("psim");
  const [iccid, setIccid] = useState("");
  const [iccidError, setIccidError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  // II. Phone
  const [imei, setImei] = useState("");
  const [imeiError, setImeiError] = useState<string | null>(null);
  const [device, setDevice] = useState<DeviceCheck | null>(null);
  // III. Plan
  const [planId, setPlanId] = useState<PlanId>("metro");
  // IV. Number
  const [mode, setMode] = useState<"new" | "port">("new");
  const [zip, setZip] = useState("");
  const [port, setPort] = useState<PortIn>(EMPTY_PORT);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  // V. Done
  const [done, setDone] = useState<Done | null>(null);

  // Stored data only after hydration: no pending-line offer or contact fields flash in from the empty server state.
  const user = hydrated ? state.user : null;
  const pendingLines = hydrated && state.user ? state.lines.filter((l) => l.status === "pending-activation") : [];
  const pending = pendingLines.find((l) => l.id === pendingId) ?? null;
  const needsContact = hydrated && !state.user;
  const plan = getPlan(planId);
  const block = device ? blockFor(device, sim) : null;
  const iccidDigits = onlyDigits(iccid);

  const go = (n: number) => {
    setSubmitError(null);
    setStep(n);
  };

  /* ---------- I. SIM ---------- */
  const choosePending = (line: AccountLine) => {
    setPendingId(line.id);
    setSim("psim");
    setPlanId(line.planId);
    setMode("new");
    setCodeError(null);
  };

  const chooseSim = (v: SimType) => {
    setSim(v);
    // Order SIMs are SIM cards: moving to eSIM must not overwrite the order's line.
    if (v === "esim") setPendingId(null);
  };

  const continueSim = () => {
    if (sim === "psim") {
      if (!validIccid(iccid)) {
        setIccidError(iccidDigits ? "That SIM number (ICCID) isn't valid. It starts with 89 and has 19 or 20 digits." : "Enter the SIM number (ICCID) printed on the card.");
        return;
      }
    } else if (!ESIM_CODE.test(code.trim().toUpperCase())) {
      setCodeError(code.trim() ? "Activation codes look like UM-ESIM-4821-7730. Check your order email." : "Enter the activation code from your order email or store receipt.");
      return;
    }
    go(1);
  };

  /* ---------- II. Phone ---------- */
  const runCheck = (v: string): DeviceCheck | null => {
    const r = checkImei(v);
    if (!r.ok) {
      setImeiError(r.message);
      setDevice(null);
      return null;
    }
    setImeiError(null);
    setDevice(r.result);
    return r.result;
  };

  const continuePhone = () => {
    const shown = !!device && device.imei === onlyDigits(imei);
    const d = shown ? device : runCheck(imei);
    if (!d || blockFor(d, sim)) return;
    // A limited phone is allowed, but show the warning before moving on.
    if (d.verdict === "limited" && !shown) return;
    go(2);
  };

  /* ---------- IV. Number + submit ---------- */
  const setPortField = (k: PortField, v: string) => {
    setPort((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (mode === "new" && !pending && !/^\d{5}$/.test(zip.trim())) e.zip = "Enter a 5-digit ZIP code so we can pick a local area code.";
    if (mode === "port") {
      if (onlyDigits(port.number).length !== 10) e.number = "Enter the 10-digit number you're bringing.";
      if (!port.carrier.trim()) e.carrier = "Which carrier is the number with now?";
      if (port.accountNumber.trim().length < 4) e.accountNumber = "Your account number with that carrier. It's on your bill or in their app.";
      if (!/^\d{4,10}$/.test(port.pin.trim())) e.pin = "The transfer PIN is 4 to 10 digits. Your current carrier gives it to you.";
    }
    if (needsContact) {
      if (!name.trim()) e.name = "Enter your name for the account.";
      if (!EMAIL.test(email.trim())) e.email = "Enter an email address like name@example.com.";
    }
    return e;
  };

  const submit = () => {
    if (!device) {
      go(1);
      return;
    }
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setSubmitError("Check the highlighted fields.");
      return;
    }
    const res = activateSim({
      sim,
      iccid: sim === "psim" ? iccidDigits : undefined,
      imei: device.imei,
      planId,
      port: mode === "port" ? { number: formatPhone(port.number), carrier: port.carrier.trim(), accountNumber: port.accountNumber.trim(), pin: port.pin.trim() } : null,
      zip: zip.trim(),
      contact: needsContact ? { name: name.trim(), email: email.trim() } : undefined,
      pendingLineId: pending?.id,
    });
    if (!res.ok) {
      setSubmitError(res.message);
      return;
    }
    setDone({
      line: res.line,
      activation: res.activation,
      reference: ref("ACT"),
      code: sim === "esim" ? code.trim().toUpperCase() : undefined,
      device,
      carrier: mode === "port" ? port.carrier.trim() : undefined,
      email: user?.email ?? email.trim(),
    });
    go(4);
  };

  const reset = () => {
    setSim("psim");
    setIccid("");
    setIccidError(null);
    setCode("");
    setCodeError(null);
    setPendingId(null);
    setImei("");
    setImeiError(null);
    setDevice(null);
    setPlanId("metro");
    setMode("new");
    setZip("");
    setPort(EMPTY_PORT);
    setName("");
    setEmail("");
    setErrors({});
    setDone(null);
    go(0);
  };

  /* ---------- summary rows ---------- */
  const muted = (t: string) => <span className={w.muted}>{t}</span>;
  const summaryRows = [
    { label: "SIM", value: sim === "psim" ? (validIccid(iccid) ? `SIM card ··${iccidDigits.slice(-4)}` : "SIM card") : "eSIM" },
    ...(pending ? [{ label: "From order", value: pending.number }] : []),
    { label: "Phone", value: device && step >= 2 ? device.device : muted("Step 2") },
    {
      label: "Plan",
      value:
        step >= 3 ? (
          <span className={w.value}>
            <RouteDot planId={plan.id} />
            {plan.name} · {money(plan.price)}/mo
          </span>
        ) : (
          muted("Step 3")
        ),
    },
    {
      label: "Number",
      value: step < 3 ? muted("Step 4") : mode === "port" ? (onlyDigits(port.number).length === 10 ? `Transfer ${formatPhone(port.number)}` : "Transfer") : pending ? pending.number : /^\d{5}$/.test(zip) ? `New, near ${zip}` : "New number",
    },
    { label: "Account", value: !hydrated ? muted("…") : user ? user.email : muted("New account") },
  ];

  return (
    <div className={w.wizard} ref={topRef}>
      <Journey steps={STEPS} current={step} color="--route-local" label="Activation progress" />
      <div className={w.split}>
        <div className={w.main}>
          {/* ---------- I. SIM ---------- */}
          {step === 0 && (
            <>
              <StepHead ref={headRef} index={0} total={TOTAL} title="Which SIM are you activating?" intro="A SIM card has its number printed on it. An eSIM comes as an activation code in your order email." />
              {pendingLines.length > 0 && (
                <div className={s.order}>
                  <h4 className={w.subhead}>From your order</h4>
                  <ul className={s.orderList}>
                    {pendingLines.map((l) => {
                      const chosen = l.id === pendingId;
                      return (
                        <li key={l.id} className={`${s.orderRow} ${chosen ? s.orderChosen : ""}`}>
                          <RouteDot planId={l.planId} shape="line" />
                          <div className={s.orderText}>
                            <p className={s.orderLabel}>{l.label}</p>
                            <p className={s.orderMeta}>
                              {l.number} · {getPlan(l.planId).name} · SIM card
                            </p>
                          </div>
                          <div className={s.orderAction}>
                            {chosen ? (
                              <>
                                <Badge tone="success">Selected</Badge>
                                <Button size="sm" variant="quiet" onClick={() => setPendingId(null)}>
                                  Use a different SIM
                                </Button>
                              </>
                            ) : (
                              <Button size="sm" variant="secondary" onClick={() => choosePending(l)}>
                                Activate the SIM from your order
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              <ChoiceList
                legend="SIM type"
                name="activate-sim"
                value={sim}
                onChange={chooseSim}
                options={[
                  { value: "psim", title: "SIM card", detail: "The small physical card. Its 19 or 20-digit number (ICCID) starts with 89." },
                  { value: "esim", title: "eSIM", detail: pending ? "Your order's SIM is a card, so choosing eSIM activates a separate line." : "A digital SIM. You'll need the activation code from your order email or store receipt." },
                ]}
              />
              {sim === "psim" ? (
                <TextField
                  label="SIM number (ICCID)"
                  mono
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={26}
                  placeholder="89…"
                  hint="Printed on the SIM card and on the card it came in."
                  value={iccid}
                  error={iccidError}
                  onChange={(e) => {
                    setIccid(e.target.value);
                    setIccidError(null);
                  }}
                  testValue={{
                    value: TEST.iccid,
                    onUse: (v) => {
                      setIccid(v);
                      setIccidError(null);
                    },
                  }}
                />
              ) : (
                <TextField
                  label="eSIM activation code"
                  mono
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={24}
                  placeholder="UM-ESIM-0000-0000"
                  hint="In your order confirmation email, or on your store receipt."
                  value={code}
                  error={codeError}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCodeError(null);
                  }}
                  testValue={{
                    value: TEST.esimCode,
                    onUse: (v) => {
                      setCode(v);
                      setCodeError(null);
                    },
                  }}
                />
              )}
              <WizardNav>
                <Button onClick={continueSim} iconEnd="arrowRight">
                  Continue
                </Button>
              </WizardNav>
            </>
          )}

          {/* ---------- II. Phone ---------- */}
          {step === 1 && (
            <form
              className={w.main}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                continuePhone();
              }}
            >
              <StepHead ref={headRef} index={1} total={TOTAL} title="Which phone will it go in?" intro="Enter the phone's IMEI so we can check it works on our network. Dial *#06# to see it." />
              <div className={w.fields}>
                <TextField
                  id={IMEI_INPUT}
                  label="IMEI"
                  mono
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={18}
                  placeholder="15 digits"
                  value={imei}
                  error={imeiError}
                  onChange={(e) => {
                    setImei(e.target.value);
                    setImeiError(null);
                    setDevice(null);
                  }}
                />
                <div className={s.tests}>
                  <TestValue
                    values={IMEI_TESTS}
                    onUse={(v) => {
                      setImei(v);
                      runCheck(v);
                    }}
                  />
                  <TestValue
                    prefix="Or see an error"
                    values={IMEI_ERROR_TESTS}
                    onUse={(v) => {
                      setImei(v);
                      runCheck(v);
                    }}
                  />
                </div>
              </div>
              <div aria-live="polite" className={s.out}>
                {device && <ImeiResult result={device} />}
                {device && block === "incompatible" && (
                  <Notice tone="error" title="This phone can't be activated">
                    <p>It doesn't support HD Voice (VoLTE), which calls on our network need. Every phone in our shop works.</p>
                    <p className={s.noticeAction}>
                      <Button href="/phones" size="sm" variant="secondary" iconEnd="arrowRight">
                        Shop phones
                      </Button>
                    </p>
                  </Notice>
                )}
                {device && block === "locked" && (
                  <Notice tone="warning" title="Unlock this phone first">
                    Ask the carrier it's locked to for an unlock (they usually unlock paid-off phones), then check it again here. Or use a different phone.
                  </Notice>
                )}
                {device && block === "esim" && (
                  <Notice tone="warning" title="This phone needs a SIM card">
                    <p>It doesn't support eSIM, so the eSIM code won't work in it. Switch to a SIM card to keep going.</p>
                    <p className={s.noticeAction}>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon="sim"
                        onClick={() => {
                          setSim("psim");
                          go(0);
                        }}
                      >
                        Use a SIM card
                      </Button>
                    </p>
                  </Notice>
                )}
                {device && !block && device.verdict === "limited" && (
                  <Notice tone="warning" title="Works on 4G LTE only">
                    Calls, texts and LTE data will work with this SIM card. The phone can't use 5G. Continue if that's fine.
                  </Notice>
                )}
              </div>
              <WizardNav onBack={() => go(0)}>
                <Button type="submit" iconEnd="arrowRight" disabled={!!block}>
                  {device && !block && device.verdict === "limited" ? "Continue on 4G LTE" : "Continue"}
                </Button>
              </WizardNav>
            </form>
          )}

          {/* ---------- III. Plan ---------- */}
          {step === 2 && (
            <>
              <StepHead ref={headRef} index={2} total={TOTAL} title="Choose a plan" intro="Every plan has unlimited talk and text. You can change plans later from your account." />
              {pending && (
                <Notice tone="neutral" title={`${getPlan(pending.planId).name} is selected from your order`}>
                  You can keep it or pick another plan for this line.
                </Notice>
              )}
              <PlanChoice value={planId} onChange={setPlanId} name="activate-plan" />
              <p className={w.quietText}>Sample prices per line, per month, before taxes and discounts.</p>
              <WizardNav onBack={() => go(1)}>
                <Button onClick={() => go(3)} iconEnd="arrowRight">
                  Continue
                </Button>
              </WizardNav>
            </>
          )}

          {/* ---------- IV. Number ---------- */}
          {step === 3 && (
            <form
              className={w.main}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <StepHead ref={headRef} index={3} total={TOTAL} title="Your number" intro="Get a new local number, or bring the one you have. Transfers usually finish within an hour." />
              <ChoiceList
                legend="Number"
                name="activate-number"
                value={mode}
                onChange={(v) => {
                  setMode(v);
                  setErrors({});
                  setSubmitError(null);
                }}
                options={[
                  pending
                    ? { value: "new", title: "Use the number from my order", detail: "It was assigned when you ordered this SIM." }
                    : { value: "new", title: "A new number", detail: "A local number, picked from your ZIP code." },
                  {
                    value: "port",
                    title: "Transfer my number",
                    detail: pending ? "Not for an order SIM: its number is already set. To bring a number, choose “Use a different SIM” at step 1." : "Bring the number you have now from another carrier.",
                    disabled: !!pending,
                  },
                ]}
              />
              {mode === "new" && pending && (
                <div className={s.keep}>
                  <p className={w.kicker}>Your number</p>
                  <p className={s.keepNumber}>{pending.number}</p>
                </div>
              )}
              {mode === "new" && !pending && (
                <TextField
                  label="ZIP code"
                  mono
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  placeholder="5 digits"
                  hint="We'll pick a number with a local area code."
                  value={zip}
                  error={errors.zip}
                  onChange={(e) => {
                    setZip(onlyDigits(e.target.value).slice(0, 5));
                    setErrors((x) => ({ ...x, zip: undefined }));
                  }}
                  testValue={{
                    value: TEST.zip.strong,
                    onUse: (v) => {
                      setZip(v);
                      setErrors((x) => ({ ...x, zip: undefined }));
                    },
                  }}
                />
              )}
              {mode === "port" && (
                <div className={w.fields}>
                  <p className={w.quietText}>Your current carrier gives you the account number and a transfer PIN, usually in their app. Keep that service on until the move finishes.</p>
                  <div className={w.pair}>
                    <TextField label="Number to transfer" mono inputMode="tel" autoComplete="tel" placeholder="(512) 555-0100" value={port.number} error={errors.number} onChange={(e) => setPortField("number", e.target.value)} testValue={{ value: TEST.portIn.number, onUse: (v) => setPortField("number", v) }} />
                    <TextField label="Current carrier" autoComplete="off" value={port.carrier} error={errors.carrier} onChange={(e) => setPortField("carrier", e.target.value)} testValue={{ value: TEST.portIn.carrier, onUse: (v) => setPortField("carrier", v) }} />
                    <TextField label="Account number" mono autoComplete="off" value={port.accountNumber} error={errors.accountNumber} onChange={(e) => setPortField("accountNumber", e.target.value)} testValue={{ value: TEST.portIn.accountNumber, onUse: (v) => setPortField("accountNumber", v) }} />
                    <TextField label="Transfer PIN" mono inputMode="numeric" autoComplete="off" value={port.pin} error={errors.pin} onChange={(e) => setPortField("pin", e.target.value)} testValue={{ value: TEST.portIn.pin, onUse: (v) => setPortField("pin", v) }} />
                  </div>
                  <div>
                    <Button
                      size="sm"
                      variant="quiet"
                      icon="check"
                      onClick={() => {
                        setPort({ ...TEST.portIn });
                        setErrors((x) => ({ ...x, number: undefined, carrier: undefined, accountNumber: undefined, pin: undefined }));
                      }}
                    >
                      Fill all four test values
                    </Button>
                  </div>
                </div>
              )}

              {needsContact && (
                <div className={`${w.fields} ${s.contact}`}>
                  <div className={w.stepHead}>
                    <h4 className={w.subhead}>Your details</h4>
                    <p className={w.quietText}>This creates your account, so you can see the line and refill it later.</p>
                  </div>
                  <div className={w.pair}>
                    <TextField
                      label="Full name"
                      autoComplete="name"
                      value={name}
                      error={errors.name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setErrors((x) => ({ ...x, name: undefined }));
                      }}
                      testValue={{ value: TEST.account.name, onUse: (v) => setName(v) }}
                    />
                    <TextField
                      label="Email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      error={errors.email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrors((x) => ({ ...x, email: undefined }));
                      }}
                      testValue={{ value: TEST.account.email, onUse: (v) => setEmail(v) }}
                    />
                  </div>
                  <p className={w.quietText}>
                    Already with us? <Link href="/sign-in?next=/activate">Sign in</Link> or{" "}
                    <button
                      type="button"
                      className={s.inlineBtn}
                      onClick={() => {
                        signInDemo();
                        setErrors((x) => ({ ...x, name: undefined, email: undefined }));
                      }}
                    >
                      use the test account
                    </button>
                    .
                  </p>
                </div>
              )}
              {user && <p className={w.quietText}>Activating on the account of {user.name} ({user.email}).</p>}

              {submitError && (
                <Notice tone="error" title="We couldn't activate yet">
                  {submitError}
                </Notice>
              )}
              <WizardNav onBack={() => go(2)}>
                <Button type="submit" icon="signal">
                  Activate
                </Button>
              </WizardNav>
            </form>
          )}

          {/* ---------- V. Done ---------- */}
          {step === 4 && done && (
            <>
              <StepHead ref={headRef} index={4} total={TOTAL} title={done.line.status === "porting" ? "Your number is on its way." : "Your line is on."} />
              <div className={s.number}>
                <p className={w.kicker}>Your number</p>
                <p className={s.bigNumber}>{done.line.number}</p>
                <div className={s.status}>
                  <Badge tone={done.line.status === "porting" ? "warning" : "success"}>{done.line.status === "porting" ? "Porting" : "Active"}</Badge>
                  <span className={w.quietText}>
                    {done.line.status === "porting"
                      ? `We're moving it from ${done.carrier ?? "your current carrier"}. That usually finishes within an hour; keep your old SIM in until then.`
                      : "Calls, texts and data work as soon as your phone shows signal."}
                  </span>
                </div>
              </div>

              {done.code ? (
                <div className={s.install}>
                  <div className={s.qr}>
                    <QrCode value={done.code} size={168} />
                    <p className={s.qrNote}>Sample code. It isn't a working eSIM.</p>
                  </div>
                  <div className={s.installBody}>
                    <h4 className={w.subhead}>Install your eSIM</h4>
                    <ol className={s.steps}>
                      <li>
                        <span>
                          <strong>Open Settings.</strong> iPhone: Cellular › Add eSIM. Android: Network &amp; internet (or Connections) › SIM manager › Add eSIM.
                        </span>
                      </li>
                      <li>
                        <span>
                          <strong>Scan this code,</strong> or enter the activation code <span className={s.mono}>{done.code}</span> by hand.
                        </span>
                      </li>
                      <li>
                        <span>
                          <strong>Turn the line on and restart your phone.</strong> Then make a test call.
                        </span>
                      </li>
                    </ol>
                  </div>
                </div>
              ) : (
                <div className={s.installBody}>
                  <h4 className={w.subhead}>Put the SIM card in</h4>
                  <ol className={s.steps}>
                    <li>
                      <span>
                        <strong>Turn your phone off</strong> and place the SIM card in the tray.
                      </span>
                    </li>
                    <li>
                      <span>
                        <strong>Turn it back on.</strong> Signal can take a few minutes to appear.
                      </span>
                    </li>
                    <li>
                      <span>
                        <strong>Make a test call</strong> to check everything works.
                      </span>
                    </li>
                  </ol>
                </div>
              )}

              <div className={s.doneActions}>
                <Button href="/account" iconEnd="arrowRight">
                  Go to my account
                </Button>
                <Button href={`/refill?number=${encodeURIComponent(done.line.number)}`} variant="secondary">
                  Refill this number
                </Button>
                <Button variant="quiet" icon="plus" onClick={reset}>
                  Activate another SIM
                </Button>
              </div>
            </>
          )}
        </div>

        <Panel as="aside" tone="raised" className={w.aside} label={done ? "Activation receipt" : "Your activation"}>
          {step === 4 && done ? (
            <div className={w.summary}>
              <div className={w.summaryHead}>
                <h3 className={w.summaryTitle}>Receipt</h3>
                <Badge>Sample</Badge>
              </div>
              <DefinitionRows
                rows={[
                  { label: "Reference", value: done.reference },
                  { label: "Number", value: done.line.number },
                  { label: "Status", value: done.line.status === "porting" ? "Porting" : "Active" },
                  { label: "SIM", value: done.activation.sim === "esim" ? "eSIM" : `SIM card ··${(done.activation.iccid ?? "").slice(-4)}` },
                  { label: "Phone", value: done.device.device },
                  {
                    label: "Plan",
                    value: (
                      <span className={w.value}>
                        <RouteDot planId={done.activation.planId} />
                        {getPlan(done.activation.planId).name}
                      </span>
                    ),
                  },
                  { label: "Account", value: done.email },
                ]}
                total={{ label: "Monthly", value: `${money(getPlan(done.activation.planId).price)}/mo` }}
              />
              <p className={w.summaryNote}>Sample activation, saved in this browser only. Your line now shows in your account.</p>
            </div>
          ) : (
            <div className={w.summary}>
              <div className={w.summaryHead}>
                <h3 className={w.summaryTitle}>Your activation</h3>
              </div>
              <DefinitionRows rows={summaryRows} />
              <p className={w.summaryNote}>Sample activation. Nothing is saved until you press Activate.</p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
