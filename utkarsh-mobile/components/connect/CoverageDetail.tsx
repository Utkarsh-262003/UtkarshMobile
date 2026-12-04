"use client";

import type { CoverageResult } from "@/lib/data/coverage";
import { TEST } from "@/lib/data/test-values";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Feedback";
import { EmptyState } from "@/components/ui/Layout";
import { NetworkSymbol } from "./NetworkSymbol";
import { StrengthScale } from "./StrengthScale";
import s from "./CoverageView.module.css";

/** Section II on /coverage: the latest lookup as a readable result, with next actions. */
export function CoverageDetail({ result, onTry }: { result: CoverageResult | null; onTry: (zip: string) => void }) {
  return (
    <div aria-live="polite">
      {!result ? (
        <EmptyState
          title="No ZIP on the board yet."
          actions={
            <>
              <Button variant="secondary" onClick={() => onTry(TEST.zip.strong)}>
                Try {TEST.zip.strong} · Austin
              </Button>
              <Button variant="quiet" onClick={() => onTry(TEST.zip.limited)}>
                Try {TEST.zip.limited} · Ketchikan
              </Button>
            </>
          }
        >
          Check a ZIP code on the board above. Outdoor and indoor strength, typical speeds and your next steps appear here.
        </EmptyState>
      ) : (
        <>
          <div className={s.detail}>
            <div className={s.place}>
              <p className={s.kicker}>
                Latest lookup · ZIP <span className={s.zip}>{result.zip}</span>
              </p>
              <h3 className={s.city}>
                {result.city}, {result.state}
              </h3>
              <p className={s.network}>
                <NetworkSymbol network={result.network} size={32} />
                <span>{result.network}</span>
              </p>
              <p className={s.note}>{result.note}</p>
              <p className={s.sample}>
                <Badge>Sample estimate</Badge>
                <span>Not a promise of service at a street address.</span>
              </p>
            </div>
            <dl className={s.facts}>
              <div className={s.fact}>
                <dt>Outdoors</dt>
                <dd>
                  <StrengthScale label="Outdoor signal" value={result.outdoor} />
                </dd>
              </div>
              <div className={s.fact}>
                <dt>Indoors</dt>
                <dd>
                  <StrengthScale label="Indoor signal" value={result.indoor} />
                </dd>
              </div>
              <div className={s.fact}>
                <dt>Typical download</dt>
                <dd className={s.speed}>
                  {result.downMbps[0]}–{result.downMbps[1]}
                  <small> Mbps</small>
                </dd>
              </div>
            </dl>
          </div>
          <div className={s.actions}>
            <Button href="/bring-your-phone" iconEnd="arrowRight">
              Check my phone
            </Button>
            <Button href="/plans" variant="secondary">
              See plans
            </Button>
            <Button href={`/stores?zip=${result.zip}`} variant="quiet" icon="pin">
              Find a store near {result.zip}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
