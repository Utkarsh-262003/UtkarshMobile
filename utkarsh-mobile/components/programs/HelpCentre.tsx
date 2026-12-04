"use client";

import Link from "next/link";
import { useId, useMemo, useState, type ReactNode } from "react";
import { FAQS, FAQ_CATEGORIES, type Faq, type FaqCategory } from "@/lib/data/faq";
import { openAssistant } from "@/components/shell/theme";
import { Disclosure, EmptyState } from "@/components/ui/Layout";
import { TestValue } from "@/components/ui/Field";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import shared from "./Shared.module.css";
import s from "./Help.module.css";

type Cat = FaqCategory | "All";

function words(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function matches(f: Faq, terms: string[]): boolean {
  if (!terms.length) return true;
  const hay = `${f.q} ${f.a} ${f.keywords.join(" ")} ${f.category}`.toLowerCase();
  return terms.every((t) => hay.includes(t));
}

/** Wraps search terms found in the text in <mark>. */
function highlight(text: string, terms: string[]): ReactNode {
  if (!terms.length) return text;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(${escaped.join("|")})`, "gi"));
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <mark key={i} className={s.mark}>
        {p}
      </mark>
    ) : (
      p
    ),
  );
}

/** Live FAQ search with category tabs; results are Disclosure rows grouped by category. */
export function HelpCentre() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Cat>("All");
  const inputId = useId();
  const terms = useMemo(() => words(query), [query]);
  const found = useMemo(() => FAQS.filter((f) => matches(f, terms)), [terms]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: found.length };
    FAQ_CATEGORIES.forEach((k) => (c[k] = found.filter((f) => f.category === k).length));
    return c;
  }, [found]);
  const shown = cat === "All" ? found : found.filter((f) => f.category === cat);
  const groups = FAQ_CATEGORIES.map((k) => ({ cat: k, items: shown.filter((f) => f.category === k) })).filter((g) => g.items.length);

  const clear = () => {
    setQuery("");
    setCat("All");
  };

  return (
    <div className={s.centre}>
      <div className={s.searchBlock}>
        <label htmlFor={inputId} className={s.searchLabel}>
          Search the help centre
        </label>
        <div className={s.searchBox}>
          <Icon name="search" size={22} className={s.searchIcon} />
          <input
            id={inputId}
            type="search"
            className={s.searchInput}
            placeholder="e.g. refill or eSIM"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            enterKeyHint="search"
          />
          {query && (
            <button type="button" className={s.searchClear} onClick={() => setQuery("")} aria-label="Clear search">
              <Icon name="x" size={18} />
            </button>
          )}
        </div>
        <TestValue
          prefix="Try"
          values={[
            { value: "esim", label: "esim" },
            { value: "refill", label: "refill" },
            { value: "keep number", label: "keep number" },
            { value: "roaming in Japan", label: "roaming in Japan (no match)" },
          ]}
          onUse={setQuery}
        />
      </div>

      <Tabs
        label="Help categories"
        value={cat}
        onChange={setCat}
        tabs={(["All", ...FAQ_CATEGORIES] as Cat[]).map((k) => ({
          value: k,
          label: (
            <span className={s.tabLabel}>
              {k}
              <span className={s.count}>{counts[k]}</span>
            </span>
          ),
        }))}
      >
        <p className="visually-hidden" aria-live="polite">
          {shown.length} {shown.length === 1 ? "answer" : "answers"}
          {query ? ` for ${query}` : ""}
        </p>
        {groups.length ? (
          <div className={s.groups}>
            {groups.map((g) => (
              <section key={g.cat} className={s.group} aria-label={g.cat}>
                <p className={s.groupHead}>
                  <span>{g.cat}</span>
                  <span className={s.groupCount}>{g.items.length}</span>
                </p>
                <div className={s.groupList}>
                  {g.items.map((f) => (
                    <Disclosure key={f.id} summary={highlight(f.q, terms)}>
                      <p>{f.a}</p>
                      {f.link && (
                        <p className={s.answerLink}>
                          <Link href={f.link.href} className={shared.textLink}>
                            {f.link.label} <Icon name="arrowRight" size={14} />
                          </Link>
                        </p>
                      )}
                    </Disclosure>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState
            title={query ? `No matches for “${query.trim()}”` : "No questions in this category"}
            actions={
              <>
                <Button icon="chat" onClick={() => openAssistant(query.trim() || undefined)}>
                  Ask the assistant
                </Button>
                <Button variant="quiet" onClick={clear}>
                  Clear search
                </Button>
              </>
            }
          >
            Try a shorter word, or ask the assistant. It knows plans, coverage, phones, refills and activation, and says when a person would help more.
          </EmptyState>
        )}
      </Tabs>
    </div>
  );
}
