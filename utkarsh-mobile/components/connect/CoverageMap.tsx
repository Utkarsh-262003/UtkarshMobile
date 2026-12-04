"use client";

import type { KeyboardEvent } from "react";
import type { CoverageResult, Network } from "@/lib/data/coverage";
import { INSET, INSET_GRID, MERIDIAN_LABELS, MERIDIAN_PATHS, NETWORK_LINKS, PARALLEL_LABELS, PARALLEL_PATHS, STATIONS, VB_H, VB_W, project } from "./geo";
import { NetworkSymbol, PinIcon, SymbolShape } from "./NetworkSymbol";
import s from "./CoverageMap.module.css";

const HALO: Record<Network, number> = { "5G Ultra": 34, "5G": 24, "4G LTE": 15 };
const LEGEND: Network[] = ["5G Ultra", "5G", "4G LTE"];

/**
 * Schematic coverage map: stations on a hairline graticule, joined like a transit diagram.
 * A wine pin glides to the latest lookup. Stations are buttons that check their ZIP.
 */
export function CoverageMap({ result, onSelect }: { result: CoverageResult | null; onSelect: (zip: string) => void }) {
  const pin = result ? project(result.lon, result.lat) : null;
  const onKey = (e: KeyboardEvent, zip: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(zip);
    }
  };

  return (
    <figure className={s.figure}>
      <div className={s.head}>
        <span>
          Coverage map<span className={s.wide}> · schematic</span>
        </span>
        <span>Sample data</span>
      </div>
      <svg className={s.map} viewBox={`0 0 ${VB_W} ${VB_H}`} role="group" aria-label="Schematic coverage map with sample data. Select a city to check its ZIP code on the board.">
        <defs>
          <clipPath id="coverage-frame">
            <rect x="0" y="0" width={VB_W} height={VB_H} />
          </clipPath>
        </defs>

        <g clipPath="url(#coverage-frame)" aria-hidden>
          {PARALLEL_PATHS.map((p, i) => (
            <path key={p.lat} d={p.d} className={s.grat} style={{ animationDelay: `${i * 60}ms` }} />
          ))}
          {MERIDIAN_PATHS.map((m, i) => (
            <path key={m.lon} d={m.d} className={s.grat} style={{ animationDelay: `${120 + i * 40}ms` }} />
          ))}
        </g>
        <g className={s.gridLabels} aria-hidden>
          {PARALLEL_LABELS.map((l) => (
            <text key={l.text} x={l.x} y={l.y}>
              {l.text}
            </text>
          ))}
          {MERIDIAN_LABELS.map((l) => (
            <text key={l.text} x={l.x} y={l.y}>
              {l.text}
            </text>
          ))}
        </g>

        <g aria-hidden>
          {NETWORK_LINKS.map((l, i) =>
            l.lte ? (
              <path key={l.id} d={l.d} className={`${s.link} ${s.lteLink}`} style={{ animationDelay: `${500 + i * 90}ms` }} />
            ) : (
              <path key={l.id} d={l.d} pathLength={1} className={`${s.link} ${s.drawLink}`} style={{ animationDelay: `${400 + i * 90}ms` }} />
            ),
          )}
        </g>

        <g aria-hidden>
          <rect x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h} className={s.insetBox} />
          {[...INSET_GRID.parallels, ...INSET_GRID.meridians].map((d) => (
            <path key={d} d={d} className={s.grat} clipPath="url(#coverage-frame)" />
          ))}
          <text x={INSET.x + 10} y={INSET.y + 18} className={s.insetLabel}>
            SE ALASKA · INSET
          </text>
        </g>

        {STATIONS.map((st, i) => {
          const active = result?.zip === st.zip;
          return (
            <g
              key={st.zip}
              transform={`translate(${st.x} ${st.y})`}
              className={`${s.station} ${active ? s.active : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${st.city}, ${st.state}: ${st.network}. Check ZIP ${st.zip}`}
              onClick={() => onSelect(st.zip)}
              onKeyDown={(e) => onKey(e, st.zip)}
            >
              <circle r="26" className={s.hit} />
              <g className={s.symScale}>
                <g className={s.pop} style={{ animationDelay: `${900 + i * 70}ms` }}>
                  <circle r={HALO[st.network]} className={s.halo} />
                  <SymbolShape network={st.network} />
                </g>
              </g>
              <g className={s.label} aria-hidden>
                <text x={st.label.dx} y={st.label.dy} textAnchor={st.label.anchor} className={s.city}>
                  {st.city}
                </text>
                <text x={st.label.dx} y={st.label.dy + 15} textAnchor={st.label.anchor} className={s.caption}>
                  {st.network.toUpperCase()} · {st.zip}
                </text>
              </g>
            </g>
          );
        })}

        {pin && result && (
          <g className={s.pin} style={{ transform: `translate(${pin.x}px, ${pin.y}px)` }} aria-hidden>
            <g className={s.pinScale}>
              <g className={s.pinDrop}>
                <circle r="13" className={s.pulse} />
                <line x1="0" y1="-11" x2="0" y2="-30" className={s.stem} />
                <rect x="-38" y="-58" width="76" height="28" rx="2" className={s.tag} />
                <text x="0" y="-38.5" textAnchor="middle" className={s.tagText}>
                  {result.zip}
                </text>
                <circle r="9.5" className={s.pinRing} />
                <circle r="4" className={s.pinCore} />
              </g>
            </g>
          </g>
        )}
      </svg>
      <figcaption className={s.legend}>
        <ul className={s.keys}>
          {LEGEND.map((n) => (
            <li key={n}>
              <NetworkSymbol network={n} size={26} />
              {n}
            </li>
          ))}
          <li>
            <PinIcon size={26} />
            Your lookup
          </li>
        </ul>
        <p className={s.hint}>Select a city to check it. Lines are schematic.</p>
      </figcaption>
    </figure>
  );
}
