"use client";

import { forwardRef, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import s from "./Wizard.module.css";

/** Step heading: "Step 2 of 3" kicker, serif title, short intro. Focus lands here on step change. */
export const StepHead = forwardRef<HTMLHeadingElement, { index: number; total: number; title: ReactNode; intro?: ReactNode }>(function StepHead({ index, total, title, intro }, ref) {
  return (
    <div className={s.stepHead}>
      <p className={s.kicker}>
        Step {index + 1} of {total}
      </p>
      <h3 ref={ref} tabIndex={-1} className={s.stepTitle}>
        {title}
      </h3>
      {intro && <p className={s.stepIntro}>{intro}</p>}
    </div>
  );
});

/** Back (quiet) on the left, the step's main action on the right. */
export function WizardNav({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  return (
    <div className={s.nav}>
      <Button variant="quiet" icon="arrowLeft" onClick={onBack} disabled={!onBack}>
        Back
      </Button>
      <div className={s.navMain}>{children}</div>
    </div>
  );
}

/**
 * When the step changes (not on first render), bring the wizard's top into view if it scrolled away
 * and move focus to the new step's heading.
 */
export function useStepFocus<T>(step: T) {
  const topRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const prev = useRef(step);
  useEffect(() => {
    if (prev.current === step) return;
    prev.current = step;
    const top = topRef.current;
    if (top && top.getBoundingClientRect().top < 72) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      top.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    headRef.current?.focus({ preventScroll: true });
  }, [step]);
  return { topRef, headRef };
}
