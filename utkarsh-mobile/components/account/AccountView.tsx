"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAppState, useHydrated } from "@/lib/store";
import { signInDemo, signOut } from "@/lib/actions";
import { money, perLinePrice } from "@/lib/pricing";
import { daysUntil, firstName, formatDate, plural } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { DefinitionRows, EmptyState, PageHeader, Section } from "@/components/ui/Layout";
import { RouteMap } from "@/components/ui/RouteMap";
import { LineRow } from "./LineRow";
import { PaymentsList } from "./PaymentsList";
import { OrdersList } from "./OrdersList";
import s from "./AccountView.module.css";

const STATION = "Account · My account";

function greeting(now: Date): string {
  const h = now.getHours();
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  return "Good evening";
}

export function AccountView() {
  const state = useAppState();
  const hydrated = useHydrated();
  const router = useRouter();
  /** Set on sign-out so the page doesn't show the signed-out state on its way to the home page. */
  const [leaving, setLeaving] = useState(false);

  /* Before hydration the store is empty, so render a quiet placeholder rather than guess. */
  if (!hydrated || leaving) {
    return (
      <>
        <PageHeader station={STATION} title={<span className={s.ghost}>My account</span>} lede={<span className={s.ghost}>Loading your lines and receipts.</span>} />
        <div className={`wrap ${s.loading}`} aria-busy="true" aria-label="Loading your account" />
      </>
    );
  }

  if (!state.user) {
    return (
      <>
        <PageHeader station={STATION} title="Your lines, in one place." lede="Sign in to see each line's plan, data and renewal date, and to change plans, add data, refill and download receipts." />
        <Section numeral="I." id="sign-in-needed">
          <EmptyState
            title="You're not signed in."
            actions={
              <>
                <Button id="account-test-account" icon="user" onClick={() => signInDemo()}>
                  Use the test account
                </Button>
                <Button href="/sign-in?next=/account" variant="quiet" iconEnd="arrowRight">
                  Sign in
                </Button>
              </>
            }
          >
            <p>The test account opens a sample account with two lines, payments and receipts. Or sign in with any email address and a password of 4 or more characters.</p>
          </EmptyState>
        </Section>
      </>
    );
  }

  const user = state.user;
  const lines = state.lines;
  const n = lines.length;
  const monthly = lines.reduce((sum, l) => sum + perLinePrice(l.planId, n, l.autopay), 0);
  const next = lines.length ? lines.reduce((a, l) => (new Date(l.renewsOn) < new Date(a.renewsOn) ? l : a)) : null;
  const onAutopay = lines.filter((l) => l.autopay).length;
  const lastCard = state.payments[0]?.method;

  return (
    <>
      <PageHeader
        station={STATION}
        title={`${greeting(new Date())}, ${firstName(user.name)}.`}
        lede={
          <>
            Member since {formatDate(user.since, { month: "long", year: "numeric" })} · {n ? plural(n, "line") : "no lines yet"} on this account.
          </>
        }
        aside={
          n > 0 && next ? (
            <dl className={s.facts}>
              <div>
                <dt>Lines</dt>
                <dd className={s.figure}>{n}</dd>
                <dd className={s.figureNote}>{onAutopay ? `${onAutopay} on autopay` : "Autopay off"}</dd>
              </div>
              <div>
                <dt>Next renewal</dt>
                <dd className={s.figure}>{formatDate(next.renewsOn, { month: "short", day: "numeric" })}</dd>
                <dd className={s.figureNote}>in {plural(daysUntil(next.renewsOn), "day")}</dd>
              </div>
              <div>
                <dt>Plans / month</dt>
                <dd className={s.figure}>{money(monthly)}</dd>
                <dd className={s.figureNote}>sample, before tax</dd>
              </div>
            </dl>
          ) : undefined
        }
      />

      <Section
        numeral="I."
        id="lines"
        title="Your lines"
        intro={n ? "Each line is its own route. Change a plan, add data, refill or pause a line; changes apply right away." : "Lines you buy or activate show up here, each drawn as its own route."}
        aside={
          <Button href="/plans" variant="quiet" icon="plus">
            Add a line
          </Button>
        }
      >
        {n === 0 ? (
          <EmptyState
            title="No lines yet."
            actions={
              <>
                <Button href="/plans" iconEnd="arrowRight">
                  Choose a plan
                </Button>
                <Button href="/activate" variant="quiet" icon="sim">
                  Activate a SIM
                </Button>
              </>
            }
          >
            <p>Pick a plan to get a new number or bring yours, or activate a SIM card you already have. Your lines will show up here.</p>
          </EmptyState>
        ) : (
          <>
            <figure className={s.map}>
              <figcaption className={s.mapHead}>
                <span>Route map · {plural(n, "line")}</span>
                <span>Sample data</span>
              </figcaption>
              <div className={s.mapDraw}>
                <RouteMap planIds={lines.map((l) => l.planId)} title="Route map of your lines" />
              </div>
            </figure>
            <ol className={s.lines}>
              {lines.map((line, i) => (
                <LineRow key={line.id} line={line} index={i} lineCount={n} />
              ))}
            </ol>
          </>
        )}
      </Section>

      <Section numeral="II." id="payments" title="Payments & receipts" intro="Refills, autopay charges, add-ons and orders, newest first. Open any payment for a receipt you can download.">
        <PaymentsList payments={state.payments} />
      </Section>

      <Section numeral="III." id="orders" title="Orders">
        <OrdersList orders={state.orders} activations={state.activations} />
      </Section>

      <Section numeral="IV." id="profile" title="Profile & settings">
        <div className={s.profile}>
          <DefinitionRows
            rows={[
              { label: "Name", value: user.name },
              { label: "Email", value: user.email },
              { label: "Member since", value: formatDate(user.since) },
              { label: "Autopay", value: n ? (onAutopay === n ? `On for all ${plural(n, "line")}` : onAutopay ? `On for ${onAutopay} of ${n} lines` : "Off") : "No lines yet" },
              ...(lastCard ? [{ label: "Last card used", value: `${lastCard} (sample)` }] : []),
            ]}
          />
          <div className={s.signOut}>
            <p className={s.signOutText}>Signing out keeps this browser&rsquo;s demo data, so your lines and receipts are here when you sign back in.</p>
            <Button
              id="sign-out"
              variant="secondary"
              onClick={() => {
                setLeaving(true);
                signOut();
                router.push("/");
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
