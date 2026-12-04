"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import type { AgentSale, AgentSession, PlanId } from "@/lib/types";
import { useAppState, useHydrated } from "@/lib/store";
import { agentSignIn, agentSignOut, recordAgentSale } from "@/lib/actions";
import { PLANS, dataLabel, getPlan } from "@/lib/data/plans";
import { MAX_LINES, money, quote } from "@/lib/pricing";
import { formatDate, plural } from "@/lib/format";
import { TEST } from "@/lib/data/test-values";
import { Section, DefinitionRows } from "@/components/ui/Layout";
import { TextField } from "@/components/ui/Field";
import { ChoiceList, Stepper } from "@/components/ui/Controls";
import { Badge, RouteDot } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { LOCAL_TEST } from "./local-data";
import shared from "./Shared.module.css";
import s from "./AgentPortal.module.css";

/** Mirrors the commission rule inside recordAgentSale (lib/actions.ts), which isn't exported. */
function previewSale(planId: PlanId, lines: number) {
  const monthly = quote(Array(lines).fill(planId), true).monthly;
  const perLine = lines * 10;
  const share = Math.round(monthly * 0.1);
  return { monthly, perLine, share, commission: perLine + share };
}

export function AgentPortal() {
  const hydrated = useHydrated();
  const state = useAppState();

  if (!hydrated) {
    return (
      <Section numeral="I." title="Agent portal">
        <div className={shared.placeholder} aria-busy="true" aria-label="Loading the portal">
          <span />
          <span />
          <span />
        </div>
      </Section>
    );
  }

  if (!state.agent) return <SignIn />;
  return <Dashboard agent={state.agent} allSales={state.agentSales} />;
}

/* ============================== sign in ============================== */

function SignIn() {
  const [id, setId] = useState("");
  const [pin, setPin] = useState("");
  const [errors, setErrors] = useState<{ id?: string; pin?: string }>({});

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const r = agentSignIn(id, pin);
    if (!r.ok) setErrors(/agent id/i.test(r.message) ? { id: r.message } : { pin: r.message });
  };

  return (
    <Section numeral="I." id="sign-in" title="Sign in" intro="Use the agent ID and PIN from your welcome email. In this demo the test agent works, and so does any ID like AG-1234 with a four-digit PIN.">
      <div className={shared.split}>
        <form className={`${shared.form} ${s.signInForm}`} onSubmit={submit} noValidate>
          <TextField
            label="Agent ID"
            mono
            autoComplete="username"
            autoCapitalize="characters"
            placeholder="AG-0000"
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setErrors((x) => ({ ...x, id: undefined }));
            }}
            error={errors.id}
            testValue={{ value: TEST.agent.id, onUse: (v) => (setId(v), setErrors((x) => ({ ...x, id: undefined }))) }}
          />
          <TextField
            label="PIN"
            type="password"
            mono
            inputMode="numeric"
            autoComplete="current-password"
            maxLength={4}
            placeholder="4 digits"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setErrors((x) => ({ ...x, pin: undefined }));
            }}
            error={errors.pin}
            testValue={{ value: TEST.agent.pin, onUse: (v) => (setPin(v), setErrors((x) => ({ ...x, pin: undefined }))) }}
          />
          <div className={shared.actions}>
            <Button type="submit" icon="lock">
              Sign in
            </Button>
            <Button variant="quiet" onClick={() => agentSignIn(TEST.agent.id, TEST.agent.pin)}>
              Use the test agent
            </Button>
          </div>
        </form>
        <aside className={shared.aside} aria-label="About the portal">
          <div className={shared.stack}>
            <p className={shared.label}>In the portal</p>
            <ul className={s.features}>
              <li>
                <Icon name="plus" size={18} /> Record a sale and see the commission before you save it
              </li>
              <li>
                <Icon name="briefcase" size={18} /> Totals for sales, lines, monthly revenue and commission
              </li>
              <li>
                <Icon name="signal" size={18} /> Coverage, phone check, activation and refill, one click away
              </li>
            </ul>
          </div>
          <div className={`${shared.stack} ${s.notYet}`}>
            <p className={shared.small}>Not an agent yet? Applying takes a few minutes.</p>
            <div>
              <Button href="/agents#apply" variant="quiet" iconEnd="arrowRight">
                Apply to become an agent
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </Section>
  );
}

/* ============================== dashboard ============================== */

const TOOLS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/coverage", icon: "signal", title: "Coverage", text: "Check a customer's ZIP before they switch." },
  { href: "/bring-your-phone", icon: "phone", title: "Phone check", text: "IMEI compatibility in a few seconds." },
  { href: "/activate", icon: "sim", title: "Activate", text: "SIM card or eSIM, with number transfer." },
  { href: "/refill", icon: "refresh", title: "Refill", text: "Any number, any amount, no sign-in." },
];

function Dashboard({ agent, allSales }: { agent: AgentSession; allSales: AgentSale[] }) {
  const sales = useMemo(() => allSales.filter((x) => x.agentId === agent.id), [allSales, agent.id]);
  const totals = useMemo(
    () =>
      sales.reduce(
        (a, x) => ({ sales: a.sales + 1, lines: a.lines + x.lines, monthly: a.monthly + x.monthly, commission: a.commission + x.commission }),
        { sales: 0, lines: 0, monthly: 0, commission: 0 },
      ),
    [sales],
  );
  const [lastId, setLastId] = useState<string | null>(null);
  const initials = agent.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className={s.agentBar}>
        <div className={`wrap ${s.agentInner}`}>
          <div className={s.who}>
            <span className={s.monogram} aria-hidden>
              {initials}
            </span>
            <div className={s.whoText}>
              <p className={s.agentName}>{agent.name}</p>
              <p className={s.agentMeta}>
                {agent.store} · <span className="mono">{agent.id}</span>
              </p>
            </div>
          </div>
          <div className={s.barActions}>
            <Badge tone="success">Signed in</Badge>
            <Button variant="quiet" size="sm" icon="arrowLeft" onClick={() => agentSignOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>

      <Section numeral="I." id="summary" title="At a glance" intro={`Totals from every sale recorded under ${agent.id}. Sample data, not real earnings.`} aside={<Badge>Sample data</Badge>}>
        <dl className={s.stats}>
          <div className={s.stat}>
            <dt>Sales</dt>
            <dd>{totals.sales}</dd>
          </div>
          <div className={s.stat}>
            <dt>Lines</dt>
            <dd>{totals.lines}</dd>
          </div>
          <div className={s.stat}>
            <dt>Monthly revenue</dt>
            <dd>{money(totals.monthly)}</dd>
          </div>
          <div className={s.stat}>
            <dt>Commission</dt>
            <dd>{money(totals.commission)}</dd>
          </div>
        </dl>
      </Section>

      <Section numeral="II." id="record" title="Record a sale" intro="Sales are priced with autopay. The preview shows exactly what will be recorded.">
        <RecordSale onRecorded={setLastId} />
      </Section>

      <Section numeral="III." id="sales" title="Sales" intro={sales.length ? `${plural(sales.length, "sale")}, newest first.` : undefined}>
        {sales.length ? (
          <SalesTable sales={sales} totals={totals} lastId={lastId} />
        ) : (
          <p className={shared.text}>No sales recorded yet. Record one above and it appears here.</p>
        )}
      </Section>

      <Section numeral="IV." id="tools" title="Quick tools">
        <ul className={shared.tools} style={{ ["--cols" as string]: 4 }}>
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
    </>
  );
}

function RecordSale({ onRecorded }: { onRecorded: (id: string) => void }) {
  const [customer, setCustomer] = useState("");
  const [planId, setPlanId] = useState<PlanId>("metro");
  const [lines, setLines] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const p = previewSale(planId, lines);
  const plan = getPlan(planId);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (customer.trim().length < 2) {
      setError("Enter the customer's name.");
      return;
    }
    const sale = recordAgentSale({ customer, planId, lines });
    if (sale) {
      onRecorded(sale.id);
      setCustomer("");
      setLines(1);
    }
  };

  return (
    <form className={shared.split} onSubmit={submit} noValidate>
      <div className={shared.form}>
        <TextField
          label="Customer name"
          autoComplete="off"
          value={customer}
          onChange={(e) => {
            setCustomer(e.target.value);
            setError(null);
          }}
          error={error}
          testValue={{ value: LOCAL_TEST.saleCustomer, onUse: (v) => (setCustomer(v), setError(null)) }}
        />
        <ChoiceList
          legend="Plan"
          name="sale-plan"
          value={planId}
          onChange={setPlanId}
          options={PLANS.map((pl) => ({
            value: pl.id,
            dot: pl.color,
            title: (
              <span className={s.planTitle}>
                <RouteDot planId={pl.id} shape="line" />
                {pl.name}
              </span>
            ),
            detail: `${dataLabel(pl)} high-speed · ${pl.tagline}`,
            aside: `${money(quote(Array(lines).fill(pl.id), true).lines[0].price)}/line`,
          }))}
        />
        <div className={s.linesRow}>
          <span className={s.linesLabel}>Lines</span>
          <Stepper label="Lines" value={lines} min={1} max={MAX_LINES} onChange={setLines} unit={(n) => (n === 1 ? "line" : "lines")} />
        </div>
      </div>

      <div className={shared.sticky}>
        <div className={s.preview} aria-live="polite">
          <div className={s.previewHead}>
            <span>Preview</span>
            <span>Sample</span>
          </div>
          <div className={s.previewBody}>
            <div className={s.previewRoute}>
              <RouteDot planId={planId} shape="line" />
              <span>
                {plural(lines, `${plan.name} line`)}
                {customer.trim() ? ` for ${customer.trim()}` : ""}
              </span>
            </div>
            <p className={s.previewPrice}>
              {money(p.monthly)}
              <small>/mo</small>
            </p>
            <DefinitionRows
              rows={[
                { label: "Monthly, with autopay", value: money(p.monthly) },
                { label: `$10 × ${plural(lines, "line")}`, value: money(p.perLine) },
                { label: `10% of ${money(p.monthly)}`, value: money(p.share) },
              ]}
              total={{ label: "Commission", value: money(p.commission) }}
            />
          </div>
          <div className={s.previewFoot}>
            <Button type="submit" fullWidth icon="plus">
              Record sale
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function SalesTable({ sales, totals, lastId }: { sales: AgentSale[]; totals: { sales: number; lines: number; monthly: number; commission: number }; lastId: string | null }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption className="visually-hidden">Sales recorded in the agent portal (sample data)</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Customer</th>
            <th scope="col">Plan</th>
            <th scope="col" className={s.num}>
              Lines
            </th>
            <th scope="col" className={s.num}>
              Monthly
            </th>
            <th scope="col" className={s.num}>
              Commission
            </th>
          </tr>
        </thead>
        <tbody>
          {sales.map((x) => (
            <tr key={x.id} className={x.id === lastId ? s.fresh : undefined}>
              <td data-label="Date" className={s.date}>
                {formatDate(x.createdAt, { month: "short", day: "numeric" })}
              </td>
              <td data-label="Customer" className={s.customer}>
                {x.customer}
                {x.id === lastId && <Badge tone="success">New</Badge>}
              </td>
              <td data-label="Plan">
                <span className={s.planCell}>
                  <RouteDot planId={x.planId} shape="line" />
                  {getPlan(x.planId).name}
                </span>
              </td>
              <td data-label="Lines" className={s.num}>
                {x.lines}
              </td>
              <td data-label="Monthly" className={s.num}>
                {money(x.monthly)}
              </td>
              <td data-label="Commission" className={`${s.num} ${s.commission}`}>
                {money(x.commission)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>
              Total · {plural(totals.sales, "sale")}
            </th>
            <td data-label="Lines" className={s.num}>
              {totals.lines}
            </td>
            <td data-label="Monthly" className={s.num}>
              {money(totals.monthly)}
            </td>
            <td data-label="Commission" className={`${s.num} ${s.commission}`}>
              {money(totals.commission)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
