"use client";

import { useCallback, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { METROS, checkCoverage, isZip, type CoverageResult } from "@/lib/data/coverage";
import { TEST } from "@/lib/data/test-values";
import { DeparturesBoard } from "@/components/ui/DeparturesBoard";
import { TestValue } from "@/components/ui/Field";
import { Section } from "@/components/ui/Layout";
import { CoverageMap } from "./CoverageMap";
import { CoverageDetail } from "./CoverageDetail";
import s from "./CoverageView.module.css";

/** Reads ?zip= (needs the <Suspense> in page.tsx). */
export function CoverageFromQuery() {
  const zip = useSearchParams().get("zip") ?? undefined;
  return <CoverageView initialZip={zip} />;
}

const KNOWN = new Set(METROS.map((m) => m.zip));

function randomZip(): string {
  for (;;) {
    const z = String(Math.floor(Math.random() * 100000)).padStart(5, "0");
    if (isZip(z) && !KNOWN.has(z)) return z;
  }
}

/**
 * The shared board keeps its own input, so outside controls (map stations, extra test values)
 * type into it and submit its form, exactly as a person would. That keeps the board's history rows.
 * If the board's markup ever changes, we fall back to showing the result directly.
 */
function typeIntoBoard(root: HTMLElement | null, zip: string): boolean {
  const input = root?.querySelector<HTMLInputElement>("form input");
  const form = input?.form;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (!input || !form || !setValue) return false;
  setValue.call(input, zip);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  window.setTimeout(() => form.requestSubmit(), 0);
  return true;
}

/**
 * `placeholder` is for the Suspense fallback (the first paint of a production build, before ?zip= is
 * known): Section II stays a quiet blank instead of an empty state that would flash and then swap.
 */
export function CoverageView({ initialZip, placeholder = false }: { initialZip?: string; placeholder?: boolean }) {
  // Seed from the query so ?zip= paints the pin and the detail on the first render.
  const [result, setResult] = useState<CoverageResult | null>(() => (initialZip ? checkCoverage(initialZip) : null));
  const boardRef = useRef<HTMLDivElement>(null);

  const lookup = useCallback((zip: string) => {
    if (typeIntoBoard(boardRef.current, zip)) return;
    const r = checkCoverage(zip);
    if (r) setResult(r);
  }, []);

  return (
    <>
      <Section numeral="I." id="board" title="Check the board" intro="Type a ZIP code, or select a city on the map. Each lookup adds a row to the board and moves the pin.">
        <div ref={boardRef}>
          <DeparturesBoard initialZip={initialZip} onResult={setResult} showLink={false} />
        </div>
        <div className={s.more}>
          <TestValue
            prefix="More test values"
            values={[
              { value: TEST.zip.city, label: `${TEST.zip.city} New York` },
              { value: "60601", label: "60601 Chicago" },
              { value: "94103", label: "94103 San Francisco" },
              { value: "random", label: "a random ZIP" },
            ]}
            onUse={(v) => lookup(v === "random" ? randomZip() : v)}
          />
        </div>
        <div className={s.mapWrap}>
          <CoverageMap result={result} onSelect={lookup} />
        </div>
      </Section>
      <Section numeral="II." id="result" title="What to expect" intro="The latest ZIP on the board, in detail.">
        {placeholder ? <div className={s.placeholder} aria-hidden /> : <CoverageDetail result={result} onTry={lookup} />}
      </Section>
    </>
  );
}
