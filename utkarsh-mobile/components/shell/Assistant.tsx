"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAppState, useHydrated } from "@/lib/store";
import { appendChat, clearChat } from "@/lib/actions";
import { GREETING, SUGGESTED_QUESTIONS, answer } from "@/lib/assistant";
import { Icon } from "@/components/ui/Icon";
import s from "./Assistant.module.css";

export function Assistant() {
  const { chat } = useAppState();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const ask = useCallback((q: string) => {
    const question = q.trim();
    if (!question) return;
    appendChat({ from: "you", text: question });
    const reply = answer(question);
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (instant) {
      appendChat({ from: "assistant", text: reply.text, links: reply.links });
      return;
    }
    setTyping(true);
    window.setTimeout(() => {
      setTyping(false);
      appendChat({ from: "assistant", text: reply.text, links: reply.links });
    }, 520);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      setOpen(true);
      if (q) ask(q);
    };
    window.addEventListener("um:assistant", onOpen);
    return () => window.removeEventListener("um:assistant", onOpen);
  }, [ask]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [chat.length, typing, open]);

  const messages = hydrated ? chat : [];

  return (
    <>
      {!open && (
        <button ref={launcherRef} type="button" className={s.launcher} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="Ask UtkarshMobile, the automated assistant" title="Ask UtkarshMobile">
          <Icon name="chat" size={22} />
          <span className={s.launcherText} aria-hidden>
            Ask UtkarshMobile
          </span>
        </button>
      )}
      {open && (
        <section className={s.panel} role="dialog" aria-modal="false" aria-labelledby="assistant-title">
          <header className={s.head}>
            <div>
              <h2 id="assistant-title" className={s.title}>
                Ask, and we&apos;ll answer
              </h2>
              <p className={s.sub}>Automated assistant · runs in your browser</p>
            </div>
            <div className={s.headTools}>
              {messages.length > 0 && (
                <button type="button" className={s.textBtn} onClick={clearChat}>
                  Clear
                </button>
              )}
              <button
                type="button"
                className={s.close}
                onClick={() => {
                  setOpen(false);
                  launcherRef.current?.focus();
                }}
                aria-label="Close assistant"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
          </header>

          <div className={s.log} ref={logRef} aria-live="polite">
            <div className={`${s.msg} ${s.them}`}>
              <span className={s.who}>UtkarshMobile</span>
              <p className={s.letter}>{GREETING.text}</p>
            </div>
            {messages.map((m) => (
              <div key={m.id} className={`${s.msg} ${m.from === "assistant" ? s.them : s.you}`}>
                <span className={s.who}>{m.from === "assistant" ? "UtkarshMobile" : "You"}</span>
                <p className={m.from === "assistant" ? s.letter : s.plain}>{m.text}</p>
                {m.links && m.links.length > 0 && (
                  <div className={s.links}>
                    {m.links.map((l) => (
                      <Link key={l.href + l.label} href={l.href} className={s.link} onClick={() => setOpen(false)}>
                        {l.label}
                        <Icon name="arrowRight" size={14} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {typing && (
              <div className={`${s.msg} ${s.them}`}>
                <span className={s.who}>UtkarshMobile</span>
                <p className={s.dots} aria-label="Writing a reply">
                  <i />
                  <i />
                  <i />
                </p>
              </div>
            )}
          </div>

          {messages.length === 0 && (
            <div className={s.suggest}>
              {SUGGESTED_QUESTIONS.map((q) => (
                <button key={q} type="button" className={s.chip} onClick={() => ask(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault();
              ask(draft);
              setDraft("");
            }}
          >
            <label htmlFor="assistant-input" className="visually-hidden">
              Your question
            </label>
            <input
              id="assistant-input"
              ref={inputRef}
              className={s.input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about plans, coverage, a ZIP or an IMEI"
              autoComplete="off"
            />
            <button type="submit" className={s.send} disabled={!draft.trim()} aria-label="Send">
              <Icon name="arrowRight" size={18} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
