import { STRENGTH_LABEL, type Strength } from "@/lib/data/coverage";
import s from "./StrengthScale.module.css";

const ORDER: Strength[] = ["limited", "partial", "good", "strong"];
const TONE: Record<Strength, string> = { strong: s.ok, good: s.ok, partial: s.warn, limited: s.err };

/** A 4-step signal scale drawn as segments of a line: Limited · Partial · Good · Strong. */
export function StrengthScale({ label, value }: { label: string; value: Strength }) {
  const level = ORDER.indexOf(value) + 1;
  return (
    <div className={`${s.scale} ${TONE[value]}`} role="img" aria-label={`${label}: ${STRENGTH_LABEL[value]}, ${level} of 4`}>
      {ORDER.map((step, i) => (
        <span key={step} className={[s.step, i < level ? s.on : "", i === level - 1 ? s.current : ""].join(" ")} aria-hidden>
          <span className={s.bar} />
          <span className={s.name}>{STRENGTH_LABEL[step]}</span>
        </span>
      ))}
    </div>
  );
}
