import type { Phone } from "@/lib/types";

/**
 * Flat, back-of-phone illustration in the chosen colour. Not a photo and not a
 * screen mock-up: a simple silhouette with the camera layout of each family.
 */
export function PhoneArt({ phone, colorId, size = 160, className }: { phone: Phone; colorId?: string; size?: number; className?: string }) {
  const color = phone.colors.find((c) => c.id === colorId) ?? phone.colors[0];
  const body = color.hex;
  const w = 100;
  const h = 200;
  const cam = (() => {
    switch (phone.shape) {
      case "iphone":
        return (
          <g>
            <rect x="12" y="12" width="38" height="38" rx="11" fill="rgb(0 0 0 / 0.12)" />
            <circle cx="24" cy="24" r="7.5" fill="#1b1b1d" stroke="rgb(255 255 255 / 0.25)" strokeWidth="1.5" />
            <circle cx="38" cy="38" r="7.5" fill="#1b1b1d" stroke="rgb(255 255 255 / 0.25)" strokeWidth="1.5" />
            <circle cx="40" cy="22" r="2.5" fill="rgb(255 255 255 / 0.55)" />
          </g>
        );
      case "galaxy":
        return (
          <g>
            {[22, 40, 58].map((cy) => (
              <circle key={cy} cx="20" cy={cy} r="7.5" fill="#1b1b1d" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1.5" />
            ))}
            <circle cx="34" cy="22" r="2" fill="rgb(255 255 255 / 0.5)" />
          </g>
        );
      case "pixel":
        return (
          <g>
            <rect x="6" y="26" width="88" height="22" rx="11" fill="rgb(0 0 0 / 0.78)" />
            <circle cx="28" cy="37" r="6" fill="#2a2b2e" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1.2" />
            <circle cx="46" cy="37" r="6" fill="#2a2b2e" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1.2" />
            <circle cx="72" cy="37" r="2.5" fill="rgb(255 255 255 / 0.55)" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="12" y="12" width="30" height="42" rx="8" fill="rgb(0 0 0 / 0.16)" />
            <circle cx="27" cy="25" r="7" fill="#1b1b1d" stroke="rgb(255 255 255 / 0.25)" strokeWidth="1.5" />
            <circle cx="27" cy="43" r="5" fill="#1b1b1d" stroke="rgb(255 255 255 / 0.25)" strokeWidth="1.5" />
          </g>
        );
    }
  })();
  return (
    <svg className={className} width={size / 2} height={size} viewBox={`-4 -4 ${w + 8} ${h + 8}`} role="img" aria-label={`${phone.name} in ${color.name}`}>
      <rect x="0" y="0" width={w} height={h} rx={phone.shape === "iphone" ? 18 : 14} fill={body} stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="3" y="3" width={w - 6} height={h - 6} rx={phone.shape === "iphone" ? 15 : 11} fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="1" />
      {cam}
      <rect x={w + 0.5} y="52" width="2.5" height="22" rx="1" fill="var(--ink)" opacity="0.3" />
    </svg>
  );
}
