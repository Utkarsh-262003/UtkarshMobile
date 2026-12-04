import type { Network } from "@/lib/data/coverage";
import s from "./NetworkSymbol.module.css";

/**
 * The map's station symbols, one per network layer:
 * 5G Ultra is a large interchange ring, 5G a medium ring, 4G LTE a small dot.
 * Drawn around (0, 0) so the map can place it with a transform.
 */
export function SymbolShape({ network }: { network: Network }) {
  if (network === "5G Ultra")
    return (
      <>
        <circle r="11" className={s.ultra} />
        <circle r="3.5" className={s.core} />
      </>
    );
  if (network === "5G") return <circle r="7" className={s.mid} />;
  return <circle r="4.5" className={s.lte} />;
}

/** The same symbol as a small inline icon for legends and result rows. */
export function NetworkSymbol({ network, size = 28 }: { network: Network; size?: number }) {
  return (
    <svg className={s.icon} width={size} height={size} viewBox="-16 -16 32 32" aria-hidden focusable="false">
      <SymbolShape network={network} />
    </svg>
  );
}

/** Pin used for "your lookup" on the map and in the legend. */
export function PinIcon({ size = 28 }: { size?: number }) {
  return (
    <svg className={s.icon} width={size} height={size} viewBox="-16 -16 32 32" aria-hidden focusable="false">
      <circle r="12" className={s.pinHalo} />
      <circle r="8" className={s.pinRing} />
      <circle r="3.5" className={s.pinCore} />
    </svg>
  );
}
