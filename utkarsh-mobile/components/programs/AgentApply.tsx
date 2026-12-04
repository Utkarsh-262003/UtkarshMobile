"use client";

import { useState, type FormEvent } from "react";
import type { AgentApplication } from "@/lib/types";
import { applyAgent } from "@/lib/actions";
import { formatDate } from "@/lib/format";
import { TEST } from "@/lib/data/test-values";
import { TextField, TestValue } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { DefinitionRows } from "@/components/ui/Layout";
import { Icon } from "@/components/ui/Icon";
import { Checkbox } from "./Check";
import { EMAIL_RE, LOCAL_TEST } from "./local-data";
import s from "./Shared.module.css";

type Field = "business" | "contact" | "email" | "city" | "agree";
const EMPTY = { business: "", contact: "", email: "", city: "" };

/** Agent application form → applyAgent → confirmation with the reference. */
export function AgentApply() {
  const [v, setV] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [done, setDone] = useState<AgentApplication | null>(null);

  const set = (k: keyof typeof EMPTY) => (value: string) => {
    setV((o) => ({ ...o, [k]: value }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const fillAll = () => {
    setV({ ...LOCAL_TEST.agentApplicant });
    setAgree(true);
    setErrors({});
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<Field, string>> = {};
    if (v.business.trim().length < 2) next.business = "Enter the name of your business.";
    if (v.contact.trim().length < 2) next.contact = "Enter the name of the person we should contact.";
    if (!EMAIL_RE.test(v.email.trim())) next.email = "Enter an email address like name@example.com.";
    if (v.city.trim().length < 2) next.city = "Enter the city your store is in.";
    if (!agree) next.agree = "Tick the box to agree to the sample agent terms.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setDone(applyAgent({ business: v.business.trim(), contact: v.contact.trim(), email: v.email.trim(), city: v.city.trim() }));
  };

  if (done) {
    return (
      <div className={s.receipt} aria-live="polite">
        <div className={s.receiptHead}>
          <p className={s.verdict}>
            <span className={`${s.verdictIcon} ${s.ok}`}>
              <Icon name="check" size={20} />
            </span>
            Application sent.
          </p>
          <p className={s.text}>
            Thanks, {done.contact.split(" ")[0]}. We&apos;ve saved your application for {done.business}. In this demo nobody reviews it, but you can open the portal straight away with the test agent.
          </p>
        </div>
        <div className={s.refBlock}>
          <span className={s.label}>Your reference</span>
          <span className={s.ref}>{done.ref}</span>
        </div>
        <DefinitionRows
          rows={[
            { label: "Business", value: done.business },
            { label: "Contact", value: done.contact },
            { label: "Email", value: done.email },
            { label: "City", value: done.city },
            { label: "Received", value: formatDate(done.createdAt) },
          ]}
        />
        <p className={s.fine}>
          Test agent for the portal: ID {TEST.agent.id} · PIN {TEST.agent.pin}
        </p>
        <div className={s.actions}>
          <Button href="/agents/portal" iconEnd="arrowRight">
            Open the agent portal
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              setDone(null);
              setV(EMPTY);
              setAgree(false);
            }}
          >
            Send another application
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <TestValue values={[{ value: "all", label: "Fill the whole form" }]} onUse={fillAll} />
      <div className={s.grid2}>
        <TextField
          label="Business name"
          autoComplete="organization"
          value={v.business}
          onChange={(e) => set("business")(e.target.value)}
          error={errors.business}
          testValue={{ value: LOCAL_TEST.agentApplicant.business, onUse: set("business") }}
        />
        <TextField
          label="Contact name"
          autoComplete="name"
          value={v.contact}
          onChange={(e) => set("contact")(e.target.value)}
          error={errors.contact}
          testValue={{ value: LOCAL_TEST.agentApplicant.contact, onUse: set("contact") }}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={v.email}
          onChange={(e) => set("email")(e.target.value)}
          error={errors.email}
          testValue={{ value: LOCAL_TEST.agentApplicant.email, onUse: set("email") }}
        />
        <TextField
          label="City"
          autoComplete="address-level2"
          value={v.city}
          onChange={(e) => set("city")(e.target.value)}
          error={errors.city}
          testValue={{ value: LOCAL_TEST.agentApplicant.city, onUse: set("city") }}
        />
      </div>
      <Checkbox
        checked={agree}
        onChange={(c) => {
          setAgree(c);
          setErrors((e) => ({ ...e, agree: undefined }));
        }}
        error={errors.agree}
      >
        I agree to the sample agent terms and to UtkarshMobile contacting me about this application. This is a demo: nothing is sent anywhere.
      </Checkbox>
      <div className={s.actions}>
        <Button type="submit" iconEnd="arrowRight">
          Send application
        </Button>
        <span className={s.small}>Takes about two minutes.</span>
      </div>
    </form>
  );
}
