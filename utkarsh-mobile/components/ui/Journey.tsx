import s from "./Journey.module.css";

/**
 * Wizard progress drawn as stations on a route line.
 * Use it at the top of every multi-step flow (checkout, activation, Lifeline, refill).
 */
export function Journey({ steps, current, color = "--ink", label = "Progress" }: { steps: string[]; current: number; color?: string; label?: string }) {
  const pct = steps.length > 1 ? (Math.min(current, steps.length - 1) / (steps.length - 1)) * 100 : 0;
  return (
    <nav aria-label={label} className={s.journey} style={{ ["--c" as string]: `var(${color})`, ["--n" as string]: steps.length }}>
      <div className={s.rail} aria-hidden>
        <span className={s.railFill} style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <ol className={s.stops}>
        {steps.map((step, i) => {
          const state = i < current ? "done" : i === current ? "current" : "next";
          return (
            <li key={step} className={`${s.stop} ${s[state]}`} aria-current={i === current ? "step" : undefined}>
              <span className={s.station} aria-hidden />
              <span className={s.stepNo}>{String(i + 1).padStart(2, "0")}</span>
              <span className={s.stepName}>
                {step}
                <span className="visually-hidden">{state === "done" ? " (done)" : state === "current" ? " (current step)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
