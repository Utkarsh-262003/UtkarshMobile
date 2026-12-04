import type { Phone } from "@/lib/types";
import s from "./Bits.module.css";

/** Quiet placeholder while the browser state loads (no flash of an empty state). */
export function Hydrating({ label = "Loading" }: { label?: string }) {
  return (
    <div className={s.hydrating} aria-busy="true">
      <span className="visually-hidden">{label}</span>
      <span className={s.bar} aria-hidden />
      <span className={s.bar} aria-hidden />
      <span className={`${s.bar} ${s.short}`} aria-hidden />
    </div>
  );
}

/** Colour dots for a phone, with the names for screen readers. */
export function Swatches({ phone, size = "md" }: { phone: Phone; size?: "sm" | "md" }) {
  const names = phone.colors.map((c) => c.name).join(", ");
  return (
    <span className={`${s.swatches} ${size === "sm" ? s.sm : ""}`} role="img" aria-label={`${phone.colors.length} ${phone.colors.length === 1 ? "colour" : "colours"}: ${names}`}>
      {phone.colors.map((c) => (
        <span key={c.id} className={s.swatch} style={{ background: c.hex }} title={c.name} />
      ))}
    </span>
  );
}
