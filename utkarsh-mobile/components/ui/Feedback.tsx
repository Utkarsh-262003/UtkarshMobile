import type { ReactNode } from "react";
import type { PlanId, Tone } from "@/lib/types";
import { Icon } from "./Icon";
import s from "./Feedback.module.css";

/** Inline message box. Tone sets the icon and colours; no coloured side stripes. */
export function Notice({ tone = "neutral", title, children, action }: { tone?: Tone; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const icon = tone === "success" ? "check" : tone === "error" || tone === "warning" ? "alert" : "info";
  return (
    <div className={`${s.notice} ${s[tone]}`} role={tone === "error" ? "alert" : "status"}>
      <Icon name={icon} size={20} className={s.noticeIcon} />
      <div className={s.noticeBody}>
        {title && <p className={s.noticeTitle}>{title}</p>}
        {children && <div className={s.noticeText}>{children}</div>}
      </div>
      {action && <div className={s.noticeAction}>{action}</div>}
    </div>
  );
}

/** Small status label: "Active", "Porting", "Sample". */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`${s.badge} ${s["b-" + tone]}`}>{children}</span>;
}

/** A plan's route colour as a station dot or a short line segment. */
export function RouteDot({ planId, shape = "dot", size = 12 }: { planId: PlanId; shape?: "dot" | "line" | "ring"; size?: number }) {
  const color = `var(--route-${planId})`;
  if (shape === "line") return <span className={s.routeLine} style={{ background: color }} aria-hidden />;
  if (shape === "ring") return <span className={s.ring} style={{ borderColor: color, width: size, height: size }} aria-hidden />;
  return <span className={s.dot} style={{ background: color, width: size, height: size }} aria-hidden />;
}

/** Usage meter drawn as a route segment that fills up. */
export function Meter({ label, used, total, unit = "GB", planId }: { label: string; used: number; total: number | null; unit?: string; planId: PlanId }) {
  const unlimited = total === null;
  const pct = unlimited ? Math.min(100, (used / 60) * 100) : total === 0 ? 0 : Math.min(100, (used / total) * 100);
  const near = !unlimited && pct >= 85;
  return (
    <div className={s.meter}>
      <div className={s.meterHead}>
        <span className={s.meterLabel}>{label}</span>
        <span className={s.meterValue}>
          {used.toFixed(1)} {unit}
          <span className={s.meterOf}> {unlimited ? "used · unlimited" : `of ${total} ${unit}`}</span>
        </span>
      </div>
      <div
        className={s.track}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={unlimited ? 60 : total ?? 0}
        aria-valuenow={Number(used.toFixed(1))}
        aria-valuetext={unlimited ? `${used.toFixed(1)} ${unit} used, unlimited` : `${used.toFixed(1)} of ${total} ${unit}`}
      >
        <span className={s.fill} style={{ transform: `scaleX(${pct / 100})`, background: near ? "var(--warn)" : `var(--route-${planId})` }} />
        {[25, 50, 75].map((t) => (
          <span key={t} className={s.tick} style={{ left: `${t}%` }} />
        ))}
      </div>
    </div>
  );
}
