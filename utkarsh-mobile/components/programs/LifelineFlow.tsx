"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { useSearchParams } from "next/navigation";
import type { LifelineApplication, LifelineStatus } from "@/lib/types";
import { toast, useAppState, useHydrated } from "@/lib/store";
import { advanceLifeline, findLifeline, submitLifeline } from "@/lib/actions";
import { TEST, onlyDigits } from "@/lib/data/test-values";
import { formatDate } from "@/lib/format";
import { money } from "@/lib/pricing";
import { Section, DefinitionRows } from "@/components/ui/Layout";
import { SelectField, TextField, TestValue } from "@/components/ui/Field";
import { Stepper } from "@/components/ui/Controls";
import { Badge, Notice } from "@/components/ui/Feedback";
import { Journey } from "@/components/ui/Journey";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { CheckList, Checkbox } from "./Check";
import {
  EMAIL_RE,
  LIFELINE_FACTOR,
  LIFELINE_MAX_DISCOUNT,
  LIFELINE_PROGRAMS,
  LOCAL_TEST,
  POVERTY_BASE,
  POVERTY_PER_PERSON,
  US_STATES,
  lifelineIncomeLimit,
  povertyGuideline,
  programShortName,
  stateName,
  type LifelineProgramId,
} from "./local-data";
import shared from "./Shared.module.css";
import s from "./Lifeline.module.css";

/* ============================== page sections II + III ============================== */

/** Reads ?track= (must sit inside <Suspense> in page.tsx). */
export function LifelineFlowFromUrl() {
  const track = useSearchParams().get("track");
  return <LifelineFlow initialTrack={track} />;
}

export function LifelineFlow({ initialTrack = null }: { initialTrack?: string | null }) {
  const [request, setRequest] = useState<{ ref: string; n: number } | null>(() => (initialTrack ? { ref: initialTrack, n: 0 } : null));
  return (
    <>
      <Section numeral="II." id="check" title="Check if you may qualify" intro="Five short stops. Nothing is sent until you submit the application, and you can go back at any time.">
        <EligibilityWizard onTrack={(ref) => setRequest({ ref, n: Date.now() })} />
      </Section>
      <Section numeral="III." id="track" title="Track an application" intro="Enter the reference from your confirmation to see where your application has reached. Statuses on this page are sample data.">
        <LifelineTracker request={request} />
      </Section>
    </>
  );
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ============================== eligibility wizard ============================== */

const STEPS = ["State", "Benefits", "Household", "Apply", "Done"];
type Choice = LifelineProgramId | "none";
type FormKey = "name" | "email" | "dob" | "street" | "city" | "addrState" | "zip";
const EMPTY_FORM: Record<FormKey, string> = { name: "", email: "", dob: "", street: "", city: "", addrState: "", zip: "" };

function parseIncome(v: string): number | null {
  const clean = v.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Number(clean);
}

function ageOn(dobISO: string): number | null {
  const d = new Date(dobISO + "T00:00:00");
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age -= 1;
  return age;
}

function EligibilityWizard({ onTrack }: { onTrack: (ref: string) => void }) {
  const [step, setStep] = useState(0);
  const [usState, setUsState] = useState("");
  const [choices, setChoices] = useState<Choice[]>([]);
  const [household, setHousehold] = useState(1);
  const [income, setIncome] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [app, setApp] = useState<LifelineApplication | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const programs = choices.filter((c): c is LifelineProgramId => c !== "none");
  const viaProgram = programs.length > 0;
  const incomeNum = parseIncome(income);
  const limit = lifelineIncomeLimit(household);
  const verdict: "qualify" | "not" | null = viaProgram ? "qualify" : choices.includes("none") && incomeNum !== null ? (incomeNum <= limit ? "qualify" : "not") : null;
  const programLabel = viaProgram ? programs.map(programShortName).join(", ") : "Income at or below 135% of guidelines";

  useEffect(() => {
    if (!moved.current) return;
    headRef.current?.focus({ preventScroll: true });
    const top = topRef.current;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [step]);

  const go = (n: number) => {
    moved.current = true;
    setErrors({});
    setStep(n);
  };

  const clearError = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  const toggle = (c: Choice) => {
    clearError("choices");
    setChoices((cur) => {
      if (c === "none") return cur.includes("none") ? [] : ["none"];
      const rest = cur.filter((x) => x !== "none");
      return rest.includes(c) ? rest.filter((x) => x !== c) : [...rest, c];
    });
  };

  const setField = (k: FormKey) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    clearError(k);
  };

  const next = () => {
    if (step === 0) {
      if (!usState) return setErrors({ usState: "Choose the state you live in." });
      setForm((f) => ({ ...f, addrState: f.addrState || usState }));
      return go(1);
    }
    if (step === 1) {
      if (!choices.length) return setErrors({ choices: "Choose at least one, or “None of these”." });
      return go(2);
    }
    if (step === 2) {
      if (!viaProgram && incomeNum === null) return setErrors({ income: "Enter your household's yearly income in dollars, for example 24000." });
      return go(3);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Partial<Record<string, string>> = {};
    if (form.name.trim().split(/\s+/).length < 2) er.name = "Enter your first and last name.";
    if (!EMAIL_RE.test(form.email.trim())) er.email = "Enter an email address like name@example.com.";
    const age = ageOn(form.dob);
    if (age === null) er.dob = "Enter your date of birth.";
    else if (age < 18 || age > 120) er.dob = "The applicant needs to be 18 or older.";
    if (form.street.trim().length < 3) er.street = "Enter your street address.";
    if (form.city.trim().length < 2) er.city = "Enter your city.";
    if (!form.addrState) er.addrState = "Choose your state.";
    if (!/^\d{5}$/.test(form.zip.trim())) er.zip = "ZIP codes are 5 digits.";
    if (!consent) er.consent = "Tick the box to confirm.";
    setErrors(er);
    if (Object.keys(er).length) return;
    const created = submitLifeline({ name: form.name.trim(), email: form.email.trim(), state: form.addrState, program: programLabel, householdSize: household });
    setApp(created);
    go(4);
  };

  const restart = () => {
    setUsState("");
    setChoices([]);
    setHousehold(1);
    setIncome("");
    setForm(EMPTY_FORM);
    setConsent(false);
    setApp(null);
    go(0);
  };

  const fillApplicant = () => {
    setForm({
      name: TEST.account.name,
      email: TEST.account.email,
      dob: LOCAL_TEST.dob,
      street: TEST.address.street,
      city: TEST.address.city,
      addrState: form.addrState || usState || TEST.address.state,
      zip: TEST.address.zip,
    });
    setConsent(true);
    setErrors({});
  };

  const altStates = usState === "AK" || usState === "HI";

  let body: ReactNode = null;
  if (step === 0) {
    body = (
      <>
        <StepHead headRef={headRef} n={1} title="Where do you live?">
          Lifeline is available in every state, commonwealth and territory. Your state tells the National Verifier which rules to use.
        </StepHead>
        <SelectField
          label="State"
          value={usState}
          onChange={(e) => {
            setUsState(e.target.value);
            clearError("usState");
          }}
          options={[{ value: "", label: "Choose a state" }, ...US_STATES]}
          error={errors.usState}
          testValue={{ value: TEST.address.state, label: stateName(TEST.address.state), onUse: (v) => (setUsState(v), clearError("usState")) }}
        />
        <div className={shared.actions}>
          <Button onClick={next} iconEnd="arrowRight">
            Continue
          </Button>
        </div>
      </>
    );
  } else if (step === 1) {
    body = (
      <>
        <StepHead headRef={headRef} n={2} title="Does anyone in your household take part in these?">
          Choose every program that applies. If none do, we&apos;ll look at household income instead.
        </StepHead>
        <CheckList
          legend="Programs"
          values={choices}
          onToggle={toggle}
          error={errors.choices}
          options={[
            ...LIFELINE_PROGRAMS.map((p) => ({ value: p.id as Choice, title: p.label, detail: p.detail })),
            { value: "none" as Choice, title: "None of these", detail: "We'll check your household income instead." },
          ]}
        />
        <TestValue
          values={[
            { value: "snap", label: "SNAP" },
            { value: "none", label: "None of these (income check)" },
          ]}
          onUse={(v) => {
            setChoices([v as Choice]);
            clearError("choices");
          }}
        />
        <div className={`${shared.actions} ${shared.actionsEnd}`}>
          <Button variant="quiet" icon="arrowLeft" onClick={() => go(0)}>
            Back
          </Button>
          <Button onClick={next} iconEnd="arrowRight">
            Continue
          </Button>
        </div>
      </>
    );
  } else if (step === 2) {
    body = (
      <>
        <StepHead headRef={headRef} n={3} title={viaProgram ? "Your household" : "Your household and income"}>
          A household is everyone who lives together and shares income and expenses, whether or not they&apos;re related.
        </StepHead>
        <div className={s.householdRow}>
          <span className={s.fieldLabel}>People in your household</span>
          <Stepper label="People" value={household} min={1} max={10} onChange={setHousehold} unit={(n) => (n === 1 ? "person" : "people")} />
        </div>
        {!viaProgram && (
          <>
            <div className={shared.stack}>
              <TextField
                label="Household income last year, before tax"
                hint="In US dollars, for everyone in the household together."
                mono
                inputMode="decimal"
                placeholder="e.g. 24000"
                value={income}
                onChange={(e) => {
                  setIncome(e.target.value);
                  clearError("income");
                }}
                error={errors.income}
              />
              <TestValue
                values={[
                  { value: LOCAL_TEST.incomeUnder, label: `${money(Number(LOCAL_TEST.incomeUnder))} (under the limit)` },
                  { value: LOCAL_TEST.incomeOver, label: `${money(Number(LOCAL_TEST.incomeOver))} (over the limit)` },
                ]}
                onUse={(v) => {
                  setIncome(v);
                  clearError("income");
                }}
              />
            </div>
            <div className={s.formula}>
              <p className={shared.label}>Sample figures for this demo</p>
              <p className={s.formulaLine}>
                {household > 1 ? (
                  <>
                    {money(POVERTY_BASE)} + {household - 1} × {money(POVERTY_PER_PERSON)} = {money(povertyGuideline(household))}
                  </>
                ) : (
                  money(POVERTY_BASE)
                )}{" "}
                × {LIFELINE_FACTOR} = <strong>{money(limit, { cents: true })}</strong>
              </p>
              <p className={shared.small}>
                135% of a sample poverty guideline for {household === 1 ? "1 person" : `${household} people`}: {money(POVERTY_BASE)} for the first person and {money(POVERTY_PER_PERSON)} for each additional person (48 contiguous states).
              </p>
              {altStates && <p className={shared.small}>Alaska and Hawaii use higher guidelines than the 48 states, so the real limit where you live is higher than this sample.</p>}
            </div>
          </>
        )}
        <div aria-live="polite">{verdict && <Verdict verdict={verdict} programs={programs} income={incomeNum} household={household} limit={limit} />}</div>
        <div className={`${shared.actions} ${shared.actionsEnd}`}>
          <Button variant="quiet" icon="arrowLeft" onClick={() => go(1)}>
            Back
          </Button>
          {verdict === "not" ? (
            <span className={s.notActions}>
              <Link href="/plans" className={shared.textLink}>
                See prepaid plans
              </Link>
              <Button variant="secondary" onClick={next} iconEnd="arrowRight">
                Apply anyway
              </Button>
            </span>
          ) : (
            <Button onClick={next} iconEnd="arrowRight">
              Continue to apply
            </Button>
          )}
        </div>
      </>
    );
  } else if (step === 3) {
    body = (
      <form className={shared.form} onSubmit={submit} noValidate>
        <StepHead headRef={headRef} n={4} title="Apply for Lifeline">
          Use your legal name and home address. The National Verifier checks them against government records.
        </StepHead>
        <p className={s.summaryLine}>
          <span>{stateName(usState)}</span>
          <span>{viaProgram ? programLabel : "Income check"}</span>
          <span>{household === 1 ? "1 person" : `${household} people`}</span>
        </p>
        <TestValue values={[{ value: "all", label: "Fill in the test applicant" }]} onUse={fillApplicant} />
        <div className={shared.grid2}>
          <TextField className={shared.span2} label="Full name" autoComplete="name" value={form.name} onChange={(e) => setField("name")(e.target.value)} error={errors.name} testValue={{ value: TEST.account.name, onUse: setField("name") }} />
          <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => setField("email")(e.target.value)} error={errors.email} testValue={{ value: TEST.account.email, onUse: setField("email") }} />
          <TextField
            label="Date of birth"
            type="date"
            autoComplete="bday"
            value={form.dob}
            onChange={(e) => setField("dob")(e.target.value)}
            error={errors.dob}
            testValue={{ value: LOCAL_TEST.dob, label: formatDate(LOCAL_TEST.dob + "T12:00:00", { month: "short", day: "numeric", year: "numeric" }), onUse: setField("dob") }}
          />
          <TextField className={shared.span2} label="Street address" autoComplete="street-address" value={form.street} onChange={(e) => setField("street")(e.target.value)} error={errors.street} testValue={{ value: TEST.address.street, onUse: setField("street") }} />
          <TextField label="City" autoComplete="address-level2" value={form.city} onChange={(e) => setField("city")(e.target.value)} error={errors.city} testValue={{ value: TEST.address.city, onUse: setField("city") }} />
          <div className={s.stateZip}>
            <SelectField
              label="State"
              value={form.addrState}
              onChange={(e) => setField("addrState")(e.target.value)}
              options={[{ value: "", label: "State" }, ...US_STATES.map((x) => ({ value: x.value, label: x.value }))]}
              error={errors.addrState}
            />
            <TextField label="ZIP" mono inputMode="numeric" maxLength={5} autoComplete="postal-code" value={form.zip} onChange={(e) => setField("zip")(onlyDigits(e.target.value))} error={errors.zip} testValue={{ value: TEST.address.zip, onUse: setField("zip") }} />
          </div>
        </div>
        <Checkbox
          checked={consent}
          onChange={(c) => {
            setConsent(c);
            clearError("consent");
          }}
          error={errors.consent}
        >
          The information is true. I understand the National Verifier will check it, that only one Lifeline benefit is allowed per household, and that I need to confirm I still qualify every year.
        </Checkbox>
        <div className={`${shared.actions} ${shared.actionsEnd}`}>
          <Button variant="quiet" icon="arrowLeft" onClick={() => go(2)}>
            Back
          </Button>
          <Button type="submit" iconEnd="arrowRight">
            Submit application
          </Button>
        </div>
      </form>
    );
  } else if (app) {
    body = (
      <div className={shared.receipt}>
        <div className={shared.receiptHead}>
          <h3 className={shared.verdict} ref={headRef} tabIndex={-1}>
            <span className={`${shared.verdictIcon} ${shared.ok}`}>
              <Icon name="check" size={20} />
            </span>
            Application received.
          </h3>
          <p className={shared.text}>We&apos;ve sent your application to the National Verifier. Keep your reference: you&apos;ll need it to track the application or if you contact us.</p>
        </div>
        <div className={shared.refBlock}>
          <span className={shared.label}>Your reference</span>
          <span className={shared.ref}>{app.ref}</span>
        </div>
        <DefinitionRows
          rows={[
            { label: "Name", value: app.name },
            { label: "Email", value: app.email },
            { label: "State", value: stateName(app.state) },
            { label: "Qualifying through", value: app.program },
            { label: "Household", value: app.householdSize === 1 ? "1 person" : `${app.householdSize} people` },
            { label: "Received", value: formatDate(app.createdAt) },
            { label: "Status", value: "Received" },
          ]}
        />
        <div className={shared.stack}>
          <p className={shared.label}>What happens next</p>
          <ol className={shared.stations}>
            <li>
              <span className={shared.stationTitle}>The National Verifier checks your eligibility</span>
              <span className={shared.stationText}>They compare your details with government records.</span>
            </li>
            <li>
              <span className={shared.stationTitle}>We email you if they need proof</span>
              <span className={shared.stationText}>For example a benefit letter or last year&apos;s tax return, sent to {app.email}.</span>
            </li>
            <li>
              <span className={shared.stationTitle}>Your discount starts</span>
              <span className={shared.stationText}>Once approved, up to {money(LIFELINE_MAX_DISCOUNT)} a month comes off your phone service.</span>
            </li>
          </ol>
        </div>
        <div className={`${shared.actions} ${shared.actionsEnd}`}>
          <Button variant="quiet" icon="refresh" onClick={restart}>
            Start a new check
          </Button>
          <Button onClick={() => onTrack(app.ref)} iconEnd="arrowRight">
            Track this application
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={shared.split} ref={topRef}>
      <div className={`${shared.main} ${s.wizard}`}>
        <Journey steps={STEPS} current={step} color="--route-first" label="Lifeline application progress" />
        <div className={s.step} key={step}>
          {body}
        </div>
      </div>
      <aside className={`${shared.aside} ${shared.sticky}`} aria-label="Your answers">
        <div className={shared.stack}>
          <p className={shared.label}>Your answers</p>
          <DefinitionRows
            rows={[
              { label: "State", value: usState ? stateName(usState) : "—" },
              { label: "Programs", value: viaProgram ? programs.map(programShortName).join(", ") : choices.includes("none") ? "None" : "—" },
              { label: "Household", value: step >= 2 ? (household === 1 ? "1 person" : `${household} people`) : "—" },
              ...(choices.includes("none") ? [{ label: "Yearly income", value: incomeNum !== null ? money(incomeNum) : "—" }] : []),
            ]}
            total={{ label: "Result", value: step === 4 ? "Applied" : verdict === "qualify" ? "May qualify" : verdict === "not" ? "May not qualify" : "—" }}
          />
        </div>
        <div className={shared.stack}>
          <p className={shared.label}>135% limits · sample figures</p>
          <table className={s.limits}>
            <caption className="visually-hidden">Sample yearly income limits by household size (135% of sample poverty guidelines)</caption>
            <thead>
              <tr>
                <th scope="col">Household</th>
                <th scope="col">Yearly limit</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <tr key={n} className={n === household && step >= 2 ? s.limitOn : undefined}>
                  <td>{n === 1 ? "1 person" : `${n} people`}</td>
                  <td>{money(lifelineIncomeLimit(n), { cents: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={shared.fine}>
            {money(POVERTY_BASE)} + {money(POVERTY_PER_PERSON)} per extra person, × {LIFELINE_FACTOR}. Sample figures for this demo, 48 contiguous states. The National Verifier makes the final decision.
          </p>
        </div>
      </aside>
    </div>
  );
}

function StepHead({ n, title, children, headRef }: { n: number; title: string; children?: ReactNode; headRef: RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className={s.stepHead}>
      <p className={shared.kicker}>Stop {String(n).padStart(2, "0")} of 05</p>
      <h3 className={shared.h3} ref={headRef} tabIndex={-1}>
        {title}
      </h3>
      {children && <p className={shared.text}>{children}</p>}
    </div>
  );
}

function Verdict({ verdict, programs, income, household, limit }: { verdict: "qualify" | "not"; programs: LifelineProgramId[]; income: number | null; household: number; limit: number }) {
  const people = household === 1 ? "1 person" : `${household} people`;
  const qualify = verdict === "qualify";
  return (
    <div className={`${s.verdict} ${qualify ? s.verdictOk : s.verdictNo}`}>
      <p className={shared.verdict}>
        <span className={`${shared.verdictIcon} ${qualify ? shared.ok : shared.warn}`}>
          <Icon name={qualify ? "check" : "info"} size={20} />
        </span>
        {qualify ? "You may qualify." : "You may not qualify."}
      </p>
      <p className={shared.text}>
        {programs.length > 0 ? (
          <>
            Because someone in your household takes part in {programs.map(programShortName).join(" and ")}, your household may qualify for Lifeline. The National Verifier makes the final decision and may ask for proof, such as a benefit letter.
          </>
        ) : qualify ? (
          <>
            A yearly income of {money(income ?? 0)} is at or below the sample limit of {money(limit, { cents: true })} for a household of {people}. The National Verifier makes the final decision and may ask for proof of income, such as a tax return or pay stubs.
          </>
        ) : (
          <>
            A yearly income of {money(income ?? 0)} is above the sample limit of {money(limit, { cents: true })} for a household of {people}, and nobody takes part in a listed program. This is only an estimate: the National Verifier makes the final decision, so you can still apply, for example if your income has dropped this year.
          </>
        )}
      </p>
    </div>
  );
}

/* ============================== tracker ============================== */

const STAGES: { key: "received" | "in-review" | "approved"; label: string }[] = [
  { key: "received", label: "Received" },
  { key: "in-review", label: "In review" },
  { key: "approved", label: "Approved" },
];

const STATUS_INDEX: Record<LifelineStatus, number> = { received: 0, "in-review": 1, "needs-documents": 1, approved: 2 };

const STATUS_COPY: Record<LifelineStatus, { badge: string; tone: "neutral" | "success" | "warning"; headline: string; text: string }> = {
  received: { badge: "Received", tone: "neutral", headline: "Received, waiting for review.", text: "We have the application and have passed it to the National Verifier." },
  "in-review": { badge: "In review", tone: "neutral", headline: "In review with the National Verifier.", text: "They are checking the details against government records. Nothing is needed from you right now." },
  "needs-documents": { badge: "Documents needed", tone: "warning", headline: "A document is needed.", text: "The National Verifier needs proof of eligibility before the review can continue." },
  approved: { badge: "Approved", tone: "success", headline: "Approved.", text: `The Lifeline discount of up to ${money(LIFELINE_MAX_DISCOUNT)} a month applies to your phone service from your next cycle (sample).` },
};

function LifelineTracker({ request }: { request: { ref: string; n: number } | null }) {
  const state = useAppState();
  const hydrated = useHydrated();
  const [value, setValue] = useState("");
  const [tracked, setTracked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback((raw: string, scroll: boolean) => {
    const ref = raw.trim().toUpperCase();
    if (!ref) {
      setTracked(null);
      setError("Enter your reference, for example LL-4821-73.");
      return;
    }
    const found = findLifeline(ref);
    if (found) {
      setTracked(found.ref.toUpperCase());
      setError(null);
    } else {
      setTracked(null);
      setError(`We couldn't find ${ref}. References look like LL-4821-73 and are in your confirmation email.`);
    }
    if (scroll) document.getElementById("track")?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    if (!request) return;
    setValue(request.ref);
    lookup(request.ref, true);
  }, [request, lookup]);

  const app = hydrated && tracked ? state.lifeline.find((a) => a.ref.toUpperCase() === tracked) ?? null : null;
  const recent = hydrated ? state.lifeline.slice(0, 4) : [];

  const simulate = () => {
    if (!app) return;
    const next = advanceLifeline(app.ref);
    if (next) toast(`Demo: ${next.ref} moved to “${STATUS_COPY[next.status].badge}”.`, next.status === "approved" ? "success" : "neutral");
  };

  return (
    <div className={s.tracker}>
      <form
        className={s.trackForm}
        onSubmit={(e) => {
          e.preventDefault();
          lookup(value, false);
        }}
        noValidate
      >
        <TextField
          label="Application reference"
          mono
          autoCapitalize="characters"
          autoComplete="off"
          placeholder="LL-0000-00"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          error={error}
          testValue={{
            value: TEST.lifeline.ref,
            onUse: (v) => {
              setValue(v);
              lookup(v, false);
            },
          }}
        />
        <Button type="submit" variant="secondary" icon="search" className={s.trackBtn}>
          Track
        </Button>
      </form>
      {recent.length > 0 && (
        <p className={s.recent}>
          <span>In this browser:</span>
          {recent.map((a) => (
            <button
              key={a.id}
              type="button"
              className={s.recentBtn}
              aria-pressed={tracked === a.ref.toUpperCase()}
              onClick={() => {
                setValue(a.ref);
                lookup(a.ref, false);
              }}
            >
              {a.ref}
            </button>
          ))}
        </p>
      )}

      <div aria-live="polite">
        {app && (
          <article className={s.status} aria-label={`Application ${app.ref}`}>
            <div className={s.statusHead}>
              <div className={s.statusRef}>
                <span className={shared.label}>Reference</span>
                <span className={s.statusRefValue}>{app.ref}</span>
              </div>
              <Badge tone={STATUS_COPY[app.status].tone}>{STATUS_COPY[app.status].badge}</Badge>
            </div>
            <div className={s.statusBody}>
              <div className={shared.stack}>
                <h3 className={shared.h3}>{STATUS_COPY[app.status].headline}</h3>
                <p className={shared.text}>{STATUS_COPY[app.status].text}</p>
              </div>
              <StatusLine status={app.status} receivedOn={app.createdAt} />
              {app.status === "approved" && (
                <Notice tone="success" title="Next: choose a plan" action={<Button href="/plans" variant="secondary" size="sm">See plans</Button>}>
                  Lifeline works with any UtkarshMobile plan. The discount shows on each bill.
                </Notice>
              )}
              <DefinitionRows
                rows={[
                  { label: "Name", value: app.name },
                  { label: "State", value: stateName(app.state) },
                  { label: "Qualifying through", value: app.program },
                  { label: "Household", value: app.householdSize === 1 ? "1 person" : `${app.householdSize} people` },
                  { label: "Received", value: formatDate(app.createdAt) },
                ]}
              />
            </div>
            <div className={s.statusFoot}>
              <Button variant="secondary" icon="play" onClick={simulate} disabled={app.status === "approved"}>
                Simulate next step (demo)
              </Button>
              <p className={shared.fine}>{app.status === "approved" ? "This application has reached the last station." : "Moves the sample status along, as the National Verifier would."}</p>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}

function StatusLine({ status, receivedOn }: { status: LifelineStatus; receivedOn: string }) {
  const current = STATUS_INDEX[status];
  const pct = (current / (STAGES.length - 1)) * 100;
  return (
    <div className={s.line}>
      <div className={s.rail} aria-hidden>
        <span className={s.railFill} style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <ol className={s.stops}>
        {STAGES.map((st, i) => {
          const state = i < current ? "done" : i === current ? "current" : "next";
          return (
            <li key={st.key} className={`${s.stop} ${s[state]}`} aria-current={i === current ? "step" : undefined}>
              <span className={s.station} aria-hidden />
              <span className={s.stopName}>{st.label}</span>
              <span className={s.stopNote}>{i === 0 ? formatDate(receivedOn, { month: "short", day: "numeric" }) : state === "current" ? "Now" : state === "done" ? "Done" : "Next"}</span>
            </li>
          );
        })}
      </ol>
      {status === "needs-documents" && (
        <div className={s.branch}>
          <span className={s.branchStation} aria-hidden />
          <div>
            <p className={s.branchTitle}>Branch: documents needed</p>
            <p className={shared.small}>Send proof such as a benefit letter or a tax return. Once it arrives, the application rejoins the line at “In review”.</p>
          </div>
        </div>
      )}
    </div>
  );
}
