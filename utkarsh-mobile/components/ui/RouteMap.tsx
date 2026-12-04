"use client";

import { useEffect, useState } from "react";
import type { PlanId } from "@/lib/types";
import { getPlan } from "@/lib/data/plans";
import s from "./RouteMap.module.css";

const OY = 150;
const X_YOU = 64;
const X_HUB = 150;
const X_END = 520;

function yFor(i: number, n: number) {
  if (n <= 1) return OY;
  const gap = Math.min(64, 236 / (n - 1));
  return OY + (i - (n - 1) / 2) * gap;
}

function branch(i: number, n: number) {
  const ty = yFor(i, n);
  const run = Math.abs(ty - OY);
  return `M${X_HUB} ${OY} L${X_HUB + run} ${ty} H${X_END}`;
}

/**
 * Transit-map drawing of an account's lines: one coloured route per line,
 * branching from "you" at a shared interchange. Routes draw in when added or changed.
 */
export function RouteMap({ planIds, title = "Route map of your lines" }: { planIds: PlanId[]; title?: string }) {
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMotion(!mq.matches);
    const on = () => setMotion(!mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const n = planIds.length;
  const spread = n > 1 ? yFor(n - 1, n) - yFor(0, n) : 0;
  const top = OY - spread / 2 - 52;
  const height = spread + 112;
  const desc = planIds.map((p, i) => `Line ${i + 1}: ${getPlan(p).name}`).join(", ");

  return (
    <svg className={s.map} viewBox={`0 ${top} 640 ${height}`} role="img" aria-label={`${title}. ${desc}.`}>
      <line x1="24" y1={OY} x2={X_HUB} y2={OY} className={s.trunk} />
      {planIds.map((p, i) => {
        const d = branch(i, n);
        return (
          <g key={`${i}-${p}-${n}`}>
            <path d={d} className={`${s.route} ${motion ? s.draw : ""}`} pathLength={1} style={{ stroke: `var(--route-${p})`, animationDelay: `${i * 60}ms` }} />
            {motion && (
              <circle r="3.5" className={s.train}>
                <animateMotion dur={`${3.2 + i * 0.7}s`} repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        );
      })}
      {planIds.map((p, i) => {
        const y = yFor(i, n);
        return (
          <g key={`st-${i}`}>
            <circle cx={X_END} cy={y} r="9" className={s.station} />
            <text x={X_END + 20} y={y - 2} className={s.label}>
              L{i + 1}
            </text>
            <text x={X_END + 20} y={y + 13} className={s.sub}>
              {getPlan(p).name.toUpperCase()}
            </text>
          </g>
        );
      })}
      <circle cx={X_YOU} cy={OY} r="17" className={s.you} />
      <circle cx={X_YOU} cy={OY} r="5" className={s.youCore} />
      <text x={X_YOU} y={OY + 40} textAnchor="middle" className={s.sub}>
        YOU
      </text>
      <rect x={X_HUB - 13} y={OY - 13} width="26" height="26" rx="13" className={s.hub} />
    </svg>
  );
}
