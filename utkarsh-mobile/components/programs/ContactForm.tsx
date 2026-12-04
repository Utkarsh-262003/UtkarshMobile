"use client";

import { useState, type FormEvent } from "react";
import type { SupportTicket } from "@/lib/types";
import { useAppState, useHydrated } from "@/lib/store";
import { submitTicket } from "@/lib/actions";
import { formatDate } from "@/lib/format";
import { TEST } from "@/lib/data/test-values";
import { openAssistant } from "@/components/shell/theme";
import { SelectField, TextArea, TextField, TestValue } from "@/components/ui/Field";
import { DefinitionRows } from "@/components/ui/Layout";
import { Badge } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EMAIL_RE, LOCAL_TEST } from "./local-data";
import shared from "./Shared.module.css";
import s from "./Help.module.css";

const TOPICS = ["Plans & billing", "Coverage & signal", "eSIM & activation", "Refills & payments", "Switching & number transfer", "Lifeline", "Something else"];
type Key = "topic" | "name" | "email" | "message";
const EMPTY: Record<Key, string> = { topic: "", name: "", email: "", message: "" };

/** Contact form → submitTicket, plus the tickets saved in this browser. */
export function ContactForm() {
  const state = useAppState();
  const hydrated = useHydrated();
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [sent, setSent] = useState<SupportTicket | null>(null);

  const set = (k: Key) => (value: string) => {
    setV((o) => ({ ...o, [k]: value }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Partial<Record<Key, string>> = {};
    if (!v.topic) er.topic = "Choose a topic so the right team reads it.";
    if (v.name.trim().length < 2) er.name = "Enter your name.";
    if (!EMAIL_RE.test(v.email.trim())) er.email = "Enter an email address like name@example.com.";
    if (v.message.trim().length < 10) er.message = "Tell us a little more: at least 10 characters.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setSent(submitTicket({ topic: v.topic, name: v.name.trim(), email: v.email.trim(), message: v.message.trim() }));
    setV(EMPTY);
  };

  const tickets = hydrated ? state.tickets : [];

  return (
    <div className={shared.split}>
      <div className={shared.main}>
        {sent ? (
          <div className={shared.receipt} aria-live="polite">
            <div className={shared.receiptHead}>
              <p className={shared.verdict}>
                <span className={`${shared.verdictIcon} ${shared.ok}`}>
                  <Icon name="check" size={20} />
                </span>
                Message sent.
              </p>
              <p className={shared.text}>
                Thanks, {sent.name.split(" ")[0]}. We reply by email to {sent.email}. In this demo the message is saved in this browser only and nobody will answer it.
              </p>
            </div>
            <div className={shared.refBlock}>
              <span className={shared.label}>Your reference</span>
              <span className={shared.ref}>{sent.ref}</span>
            </div>
            <DefinitionRows
              rows={[
                { label: "Topic", value: sent.topic },
                { label: "Name", value: sent.name },
                { label: "Email", value: sent.email },
                { label: "Sent", value: formatDate(sent.createdAt) },
              ]}
            />
            <div className={shared.actions}>
              <Button variant="quiet" icon="plus" onClick={() => setSent(null)}>
                Send another message
              </Button>
            </div>
          </div>
        ) : (
          <form className={shared.form} onSubmit={submit} noValidate>
            <TestValue
              values={[{ value: "all", label: "Fill the whole form" }]}
              onUse={() => {
                setV({ topic: LOCAL_TEST.ticket.topic, name: TEST.account.name, email: TEST.account.email, message: LOCAL_TEST.ticket.message });
                setErrors({});
              }}
            />
            <SelectField
              label="Topic"
              value={v.topic}
              onChange={(e) => set("topic")(e.target.value)}
              options={[{ value: "", label: "Choose a topic" }, ...TOPICS.map((t) => ({ value: t, label: t }))]}
              error={errors.topic}
              testValue={{ value: LOCAL_TEST.ticket.topic, onUse: set("topic") }}
            />
            <div className={shared.grid2}>
              <TextField label="Name" autoComplete="name" value={v.name} onChange={(e) => set("name")(e.target.value)} error={errors.name} testValue={{ value: TEST.account.name, onUse: set("name") }} />
              <TextField label="Email" type="email" autoComplete="email" value={v.email} onChange={(e) => set("email")(e.target.value)} error={errors.email} testValue={{ value: TEST.account.email, onUse: set("email") }} />
            </div>
            <TextArea
              label="Message"
              rows={5}
              value={v.message}
              onChange={(e) => set("message")(e.target.value)}
              error={errors.message}
              hint="Leave out card numbers and PINs. We never need them by message."
              testValue={{ value: LOCAL_TEST.ticket.message, label: "Autopay question", onUse: set("message") }}
            />
            <div className={shared.actions}>
              <Button type="submit" iconEnd="arrowRight">
                Send message
              </Button>
              <span className={shared.small}>We usually reply by email.</span>
            </div>
          </form>
        )}
      </div>

      <aside className={shared.aside} aria-label="Your messages and other ways to get help">
        <div className={shared.stack}>
          <p className={shared.label}>Your messages</p>
          {hydrated &&
            (tickets.length ? (
              <ul className={s.tickets}>
                {tickets.map((t) => (
                  <li key={t.id} className={s.ticket}>
                    <span className={s.ticketRef}>{t.ref}</span>
                    <Badge tone={t.status === "answered" ? "success" : "neutral"}>{t.status === "answered" ? "Answered" : "Open"}</Badge>
                    <span className={s.ticketTopic}>{t.topic}</span>
                    <span className={s.ticketDate}>{formatDate(t.createdAt, { month: "short", day: "numeric" })}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={shared.small}>Messages you send from this browser appear here, with their reference and status.</p>
            ))}
        </div>
        <div className={`${shared.stack} ${s.faster}`}>
          <p className={shared.label}>Faster answers</p>
          <p className={shared.small}>The assistant answers straight away and knows plans, coverage, phones, refills and activation.</p>
          <div className={s.fasterActions}>
            <Button variant="secondary" icon="chat" onClick={() => openAssistant()}>
              Ask the assistant
            </Button>
            <Button href="/stores" variant="quiet" icon="store">
              Visit a store
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
