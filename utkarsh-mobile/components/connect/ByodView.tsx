"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PlanId, SimType, Tone } from "@/lib/types";
import { checkImei, type DeviceCheck, type Verdict } from "@/lib/data/devices";
import { getPlan } from "@/lib/data/plans";
import { AUTOPAY_DISCOUNT, MULTI_LINE_DISCOUNT, MULTI_LINE_MIN, money } from "@/lib/pricing";
import { addLine } from "@/lib/actions";
import { Button } from "@/components/ui/Button";
import { ChoiceList } from "@/components/ui/Controls";
import { TestValue, TextField } from "@/components/ui/Field";
import { Badge, Notice, RouteDot } from "@/components/ui/Feedback";
import { Journey } from "@/components/ui/Journey";
import { DefinitionRows, Panel } from "@/components/ui/Layout";
import { Tabs } from "@/components/ui/Tabs";
import { ImeiResult } from "./ImeiResult";
import { IMEI_ERROR_TESTS, IMEI_TESTS, formatImei } from "./imei";
import { PlanChoice } from "./PlanChoice";
import { StepHead, WizardNav, useStepFocus } from "./Wizard";
import w from "./Wizard.module.css";
import s from "./Byod.module.css";

/** Reads ?imei= (needs the <Suspense> in page.tsx). A new IMEI in the URL starts a fresh check. */
export function ByodFromQuery() {
  const imei = useSearchParams().get("imei") ?? "";
  return <ByodView key={imei} initialImei={imei} />;
}

const STEPS = ["Find your IMEI", "Check", "Choose a plan"];
const IMEI_INPUT = "byod-imei";

export const VERDICT_BADGE: Record<Verdict, { tone: Tone; text: string }> = {
  compatible: { tone: "success", text: "Ready" },
  limited: { tone: "warning", text: "4G LTE only" },
  locked: { tone: "warning", text: "Locked" },
  incompatible: { tone: "error", text: "Won't work" },
};

const SETTINGS_PATHS = {
  iphone: { stops: ["Settings", "General", "About", "IMEI"], note: "Scroll down past the model name. Touch and hold the number to copy it." },
  android: { stops: ["Settings", "About phone", "IMEI"], note: "On some phones it's under About phone › Status › IMEI information." },
};

function initialCheck(imei: string) {
  return imei ? checkImei(imei) : null;
}

export function ByodView({ initialImei = "" }: { initialImei?: string }) {
  const router = useRouter();
  // ?imei= prefills and checks straight away, landing on the Check step with the verdict showing.
  const [first] = useState(() => initialCheck(initialImei));
  const [step, setStep] = useState(initialImei ? 1 : 0);
  const [imei, setImei] = useState(initialImei);
  const [error, setError] = useState<string | null>(first && !first.ok ? first.message : null);
  const [result, setResult] = useState<DeviceCheck | null>(first && first.ok ? first.result : null);
  const [platform, setPlatform] = useState<"iphone" | "android">("iphone");
  const [planId, setPlanId] = useState<PlanId>("metro");
  const [sim, setSim] = useState<SimType>("esim");
  const [cartFull, setCartFull] = useState(false);
  const { topRef, headRef } = useStepFocus(step);

  // eSIM depends on the phone, not the verdict (some "compatible" phones have no eSIM).
  const simChoice: SimType = result && !result.esim ? "psim" : sim;

  const check = (v: string) => {
    const r = checkImei(v);
    if (!r.ok) {
      setResult(null);
      setError(r.message);
      return;
    }
    setError(null);
    setResult(r.result);
  };

  const checkAgain = () => {
    setResult(null);
    setError(null);
    setImei("");
    document.getElementById(IMEI_INPUT)?.focus();
  };

  const addToCart = () => {
    if (!result) return;
    const id = addLine(planId, { byodImei: result.imei, sim: simChoice });
    if (!id) {
      setCartFull(true);
      return;
    }
    router.push("/cart");
  };

  const plan = getPlan(planId);

  const nextAction = () => {
    if (!result)
      return (
        <Button type="submit" iconEnd="arrowRight">
          Check this IMEI
        </Button>
      );
    if (result.verdict === "compatible" || result.verdict === "limited")
      return (
        <Button onClick={() => setStep(2)} iconEnd="arrowRight">
          Choose a plan
        </Button>
      );
    if (result.verdict === "locked")
      return (
        <Button onClick={checkAgain} icon="refresh">
          Check again
        </Button>
      );
    return (
      <>
        <Button variant="quiet" onClick={checkAgain}>
          Check another phone
        </Button>
        <Button href="/phones" iconEnd="arrowRight">
          Shop phones
        </Button>
      </>
    );
  };

  return (
    <div className={w.wizard} ref={topRef}>
      <Journey steps={STEPS} current={step} color="--route-local" label="Bring your phone progress" />
      <div className={w.split}>
        <div className={w.main}>
          {step === 0 && (
            <>
              <StepHead ref={headRef} index={0} total={3} title="Find your IMEI" intro="Every phone has a 15-digit IMEI. It tells us the model and what it supports, so we can check it in a second." />
              <div className={s.dial}>
                <p className={s.dialLabel}>Quickest: open the Phone app and dial</p>
                <p className={s.dialCode} aria-label="star, hash, zero, six, hash">
                  *#06#
                </p>
                <p className={s.dialNote}>The IMEI appears on screen. Phones with two SIMs show two numbers; either one works.</p>
              </div>
              <div>
                <h4 className={s.tabsTitle}>Or find it in Settings</h4>
                <Tabs
                  label="Where to find the IMEI in Settings"
                  value={platform}
                  onChange={setPlatform}
                  tabs={[
                    { value: "iphone", label: "iPhone" },
                    { value: "android", label: "Android" },
                  ]}
                >
                  <ol className={s.path}>
                    {SETTINGS_PATHS[platform].stops.map((stop) => (
                      <li key={stop}>{stop}</li>
                    ))}
                  </ol>
                  <p className={s.pathNote}>{SETTINGS_PATHS[platform].note}</p>
                </Tabs>
              </div>
              <p className={w.quietText}>It's also printed on the phone's box, and on the SIM tray of many phones.</p>
              <WizardNav>
                <Button onClick={() => setStep(1)} iconEnd="arrowRight">
                  I have it
                </Button>
              </WizardNav>
            </>
          )}

          {step === 1 && (
            <form
              className={w.main}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                check(imei);
              }}
            >
              <StepHead ref={headRef} index={1} total={3} title="Check your phone" intro="Enter the IMEI and we'll check 5G, HD Voice, eSIM and whether it's unlocked." />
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
                  error={error}
                  hint="Dial *#06# to see it."
                  onChange={(e) => {
                    setImei(e.target.value);
                    setResult(null);
                    setError(null);
                  }}
                />
                <div className={s.tests}>
                  <TestValue
                    values={IMEI_TESTS}
                    onUse={(v) => {
                      setImei(v);
                      check(v);
                    }}
                  />
                  <TestValue
                    prefix="Or see an error"
                    values={IMEI_ERROR_TESTS}
                    onUse={(v) => {
                      setImei(v);
                      check(v);
                    }}
                  />
                </div>
              </div>
              <div aria-live="polite" className={s.out}>
                {result && <ImeiResult result={result} />}
                {result?.verdict === "locked" && (
                  <div className={s.unlock}>
                    <h4 className={w.subhead}>How to unlock it</h4>
                    <ol className={s.steps}>
                      <li>
                        <span>
                          <strong>Pay off the phone if there's a balance.</strong> Carriers usually unlock a phone once it's paid for.
                        </span>
                      </li>
                      <li>
                        <span>
                          <strong>Ask your current carrier to unlock it.</strong> Use their app, website or support line, and give them the IMEI above.
                        </span>
                      </li>
                      <li>
                        <span>
                          <strong>Restart the phone when they confirm,</strong> then check it again here.
                        </span>
                      </li>
                    </ol>
                  </div>
                )}
                {result?.verdict === "incompatible" && <p className={w.quietText}>Every phone in our shop works with UtkarshMobile, and most unlocked phones from the last few years do too.</p>}
              </div>
              <WizardNav onBack={() => setStep(0)}>{nextAction()}</WizardNav>
            </form>
          )}

          {step === 2 && result && (
            <>
              <StepHead ref={headRef} index={2} total={3} title="Choose a plan" intro="Pick a plan for this phone. You can add more lines, on any mix of plans, from the cart." />
              {result.verdict === "limited" && (
                <Notice tone="warning" title="This phone works on 4G LTE">
                  Calls, texts and LTE data work on every plan. It can't use 5G, and it needs a SIM card.
                </Notice>
              )}
              <PlanChoice value={planId} onChange={setPlanId} name="byod-plan" />
              <p className={w.quietText}>
                Sample prices per line, per month, before taxes. Autopay takes {money(AUTOPAY_DISCOUNT)} off each line; {MULTI_LINE_MIN} or more lines take {money(MULTI_LINE_DISCOUNT)} off every line.
              </p>
              <ChoiceList
                legend="SIM type"
                name="byod-sim"
                value={simChoice}
                onChange={setSim}
                options={[
                  {
                    value: "esim",
                    title: "eSIM",
                    detail: result.esim ? "Set up in minutes by scanning a code. Nothing to wait for." : "This phone doesn't support eSIM.",
                    disabled: !result.esim,
                  },
                  { value: "psim", title: "SIM card", detail: "A small card we mail to you. Activate it when it arrives." },
                ]}
              />
              {cartFull && (
                <Notice tone="warning" title="Your cart is full">
                  <p>A cart holds up to 5 lines. Remove one there, then add this phone.</p>
                  <p className={s.noticeAction}>
                    <Button href="/cart" size="sm" variant="secondary" iconEnd="arrowRight">
                      Open cart
                    </Button>
                  </p>
                </Notice>
              )}
              <WizardNav onBack={() => setStep(1)}>
                <Button onClick={addToCart} icon="bag">
                  Add to cart
                </Button>
              </WizardNav>
            </>
          )}
        </div>

        <Panel as="aside" tone="raised" className={w.aside} label="Your phone">
          <div className={w.summary}>
            <div className={w.summaryHead}>
              <h3 className={w.summaryTitle}>Your phone</h3>
              {result && <Badge tone={VERDICT_BADGE[result.verdict].tone}>{VERDICT_BADGE[result.verdict].text}</Badge>}
            </div>
            <DefinitionRows
              rows={[
                { label: "IMEI", value: result ? formatImei(result.imei) : <span className={w.muted}>Not checked yet</span> },
                { label: "Phone", value: result ? result.device : <span className={w.muted}>–</span> },
                { label: "Network", value: result ? (result.verdict === "incompatible" ? "Not supported" : result.fiveG ? "5G and 4G LTE" : "4G LTE") : <span className={w.muted}>–</span> },
                {
                  label: "Plan",
                  value:
                    step === 2 ? (
                      <span className={w.value}>
                        <RouteDot planId={plan.id} />
                        {plan.name} · {money(plan.price)}/mo
                      </span>
                    ) : (
                      <span className={w.muted}>Step 3</span>
                    ),
                },
                { label: "SIM", value: step === 2 ? (simChoice === "esim" ? "eSIM" : "SIM card") : <span className={w.muted}>Step 3</span> },
              ]}
            />
            <p className={w.summaryNote}>Sample check. Nothing is saved until you add the line to your cart.</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
