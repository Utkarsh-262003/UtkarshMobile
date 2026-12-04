"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { checkCoverage, type CoverageResult, type Strength, STRENGTH_LABEL } from "@/lib/data/coverage";
import { TEST } from "@/lib/data/test-values";
import { FlapText } from "./FlapText";
import { Icon } from "./Icon";
import s from "./DeparturesBoard.module.css";

const STATUS: Record<Strength, { text: string; cls: string }> = {
  strong: { text: "Good service", cls: "ok" },
  good: { text: "Good service", cls: "ok" },
  partial: { text: "Part service", cls: "warn" },
  limited: { text: "Limited", cls: "err" },
};

/**
 * Coverage check styled as a split-flap departures board. Each lookup adds a row on top.
 * `onResult` lets a page react (e.g. move a map pin). Results are sample data.
 */
export function DeparturesBoard({ initialZip, onResult, maxRows = 4, showLink = true }: { initialZip?: string; onResult?: (r: CoverageResult) => void; maxRows?: number; showLink?: boolean }) {
  const [zip, setZip] = useState(initialZip ?? "");
  const [rows, setRows] = useState<CoverageResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const run = (z: string) => {
    const r = checkCoverage(z.trim());
    if (!r) {
      setError("Enter a 5-digit ZIP code.");
      return;
    }
    setError(null);
    setRows((prev) => [r, ...prev.filter((p) => p.zip !== r.zip)].slice(0, maxRows));
    onResult?.(r);
  };

  useEffect(() => {
    if (initialZip) run(initialZip);
  }, [initialZip]);

  const latest = rows[0];

  return (
    <div className={s.board}>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          run(zip);
        }}
      >
        <label htmlFor="board-zip" className={s.zipLabel}>
          ZIP
        </label>
        <input
          id="board-zip"
          className={s.input}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={5}
          placeholder="_____"
          value={zip}
          onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? "board-zip-error" : undefined}
        />
        <button type="submit" className={s.go}>
          Check signal
        </button>
        <p className={s.tests}>
          <span>Use test value:</span>
          {[TEST.zip.strong, TEST.zip.partial, TEST.zip.limited].map((z) => (
            <button
              key={z}
              type="button"
              className={s.chip}
              onClick={() => {
                setZip(z);
                run(z);
              }}
            >
              {z}
            </button>
          ))}
        </p>
      </form>
      {error && (
        <p className={s.error} id="board-zip-error" role="alert">
          {error}
        </p>
      )}
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Coverage results, newest first (sample data)</caption>
          <thead>
            <tr>
              <th scope="col">ZIP</th>
              <th scope="col" className={s.optional}>
                Area
              </th>
              <th scope="col">Network</th>
              <th scope="col" className={s.optional}>
                Indoor
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody aria-live="polite">
            {rows.length === 0 ? (
              <tr>
                <td className={s.dim}>-----</td>
                <td className={`${s.dim} ${s.optional}`}>Awaiting ZIP</td>
                <td className={s.dim}>--</td>
                <td className={`${s.dim} ${s.optional}`}>--</td>
                <td className={s.dim}>--</td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={r.zip} className={i > 0 ? s.older : undefined}>
                  <td>
                    <FlapText text={r.zip} />
                  </td>
                  <td className={s.optional}>
                    <FlapText text={`${r.city} ${r.state}`} delay={60} />
                  </td>
                  <td>
                    <FlapText text={r.network} delay={120} />
                  </td>
                  <td className={s.optional}>
                    <FlapText text={STRENGTH_LABEL[r.indoor]} delay={180} />
                  </td>
                  <td className={s[STATUS[r.indoor].cls]}>
                    <FlapText text={STATUS[r.indoor].text} delay={240} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className={s.foot}>
        <p>{latest ? latest.note : "Results are sample estimates for this demo."}</p>
        {showLink && latest && (
          <Link href={`/coverage?zip=${latest.zip}`} className={s.more}>
            Full details for {latest.zip}
            <Icon name="arrowRight" size={16} />
          </Link>
        )}
      </div>
    </div>
  );
}
