"use client";

import type { ReactNode } from "react";
import type { Store } from "@/lib/data/stores";
import s from "./StoreMap.module.css";

export interface MapPin {
  id: string;
  n: number;
  store: Store;
  miles: number | null;
}

export interface MapOrigin {
  label: string;
  lat: number;
  lon: number;
}

const W = 320;
const NICE = [0.5, 1, 2, 3, 5, 10, 15, 25, 50, 100, 250, 500, 1000, 2000, 3000];
const CLUSTER_PX = 14;
const MIN_GAP = 25;

function fmtMi(n: number) {
  return n < 1 ? n.toFixed(2).replace(/0$/, "") : n.toLocaleString("en-US");
}

interface Placed {
  x: number;
  y: number;
  members: MapPin[];
}

function cluster(points: { pin: MapPin; x: number; y: number }[]): Placed[] {
  const out: Placed[] = [];
  for (const p of points) {
    const near = out.find((c) => Math.hypot(c.x - p.x, c.y - p.y) < CLUSTER_PX);
    if (near) near.members.push(p.pin);
    else out.push({ x: p.x, y: p.y, members: [p.pin] });
  }
  return out;
}

/** Nudges pins apart so neighbours never overlap (they stay close to their true spot). */
function relax(items: Placed[], H: number): Placed[] {
  for (let iter = 0; iter < 24; iter++) {
    let moved = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const gap = MIN_GAP + (a.members.length > 1 || b.members.length > 1 ? 10 : 0);
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 0.01) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        const push = (gap - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
        moved = true;
      }
    }
    for (const c of items) {
      c.x = Math.min(Math.max(c.x, 16), W - 16);
      c.y = Math.min(Math.max(c.y, 16), H - 16);
    }
    if (!moved) break;
  }
  return items;
}

function clusterLabel(ns: number[]) {
  if (ns.length === 1) return String(ns[0]);
  const sorted = [...ns].sort((a, b) => a - b);
  const consecutive = sorted.every((n, i) => i === 0 || n === sorted[i - 1] + 1);
  return consecutive ? `${sorted[0]}–${sorted[sorted.length - 1]}` : sorted.join("·");
}

/**
 * Schematic store map drawn in SVG: no tiles, no external maps.
 * With an origin: miles east/north of it, a square graticule and range rings.
 * Without one: a latitude/longitude graticule of the whole country, one pin per cluster.
 */
export function StoreMap({ origin, pins, activeId, onPick, note }: { origin: MapOrigin | null; pins: MapPin[]; activeId: string | null; onPick: (id: string) => void; note?: string }) {
  let H = W;
  let grid: ReactNode = null;
  let placed: Placed[] = [];
  let originXY: [number, number] | null = null;
  let label = "";

  if (origin) {
    const cx = W / 2;
    const cy = H / 2;
    const RP = 128;
    const cosLat = Math.cos((origin.lat * Math.PI) / 180);
    const maxMi = Math.max(0.4, ...pins.map((p) => p.miles ?? 0));
    const R = NICE.find((x) => x >= maxMi * 1.12) ?? NICE[NICE.length - 1];
    const toXY = (lat: number, lon: number): [number, number] => {
      const dx = (lon - origin.lon) * 69.17 * cosLat;
      const dy = (lat - origin.lat) * 69.0;
      return [cx + (dx / R) * RP, cy - (dy / R) * RP];
    };
    originXY = [cx, cy];
    placed = relax(
      cluster(
        pins.map((pin) => {
          const [x, y] = toXY(pin.store.lat, pin.store.lon);
          return { pin, x, y };
        }),
      ),
      H,
    );
    const step = RP / 2;
    const lines: number[] = [];
    for (let k = -3; k <= 3; k++) lines.push(cx + k * step);
    grid = (
      <g aria-hidden>
        {lines.map((v) => (
          <g key={v}>
            <line x1={v} y1={0} x2={v} y2={H} className={v === cx ? s.axis : s.grid} />
            <line x1={0} y1={v} x2={W} y2={v} className={v === cy ? s.axis : s.grid} />
          </g>
        ))}
        {[RP / 2, RP].map((r, i) => (
          <g key={r}>
            <circle cx={cx} cy={cy} r={r} className={s.ring} />
            <text x={cx + r * 0.7071 + 4} y={cy - r * 0.7071 - 4} className={s.ringLabel}>
              {fmtMi(i === 0 ? R / 2 : R)} mi
            </text>
          </g>
        ))}
        <g transform={`translate(${W - 22} 22)`} className={s.north}>
          <path d="M0 -12 L5 2 L0 -1 L-5 2 Z" />
          <text x={0} y={14} textAnchor="middle">
            N
          </text>
        </g>
      </g>
    );
    label = `Schematic map centred on ${origin.label}, rings at ${fmtMi(R / 2)} and ${fmtMi(R)} miles, showing ${pins.length} ${pins.length === 1 ? "store" : "stores"}.`;
  } else {
    const lats = pins.map((p) => p.store.lat);
    const lons = pins.map((p) => p.store.lon);
    let minLat = pins.length ? Math.min(...lats) : 25;
    let maxLat = pins.length ? Math.max(...lats) : 49;
    let minLon = pins.length ? Math.min(...lons) : -124;
    let maxLon = pins.length ? Math.max(...lons) : -67;
    // Keep a sensible minimum extent so one city doesn't fill the frame.
    const growLat = Math.max(0, 6 - (maxLat - minLat)) / 2;
    const growLon = Math.max(0, 10 - (maxLon - minLon)) / 2;
    minLat -= growLat;
    maxLat += growLat;
    minLon -= growLon;
    maxLon += growLon;
    const PAD_X = 34;
    const PAD_Y = 30;
    const midLat = (minLat + maxLat) / 2;
    const cosLat = Math.cos((midLat * Math.PI) / 180);
    const scale = (W - 2 * PAD_X) / ((maxLon - minLon) * cosLat);
    H = Math.round(Math.max(200, (maxLat - minLat) * scale + 2 * PAD_Y));
    const offY = (H - (maxLat - minLat) * scale) / 2;
    const toXY = (lat: number, lon: number): [number, number] => [PAD_X + (lon - minLon) * cosLat * scale, offY + (maxLat - lat) * scale];
    placed = relax(
      cluster(
        pins.map((pin) => {
          const [x, y] = toXY(pin.store.lat, pin.store.lon);
          return { pin, x, y };
        }),
      ),
      H,
    );
    // Visible extent, including the padding, for the graticule.
    minLon -= PAD_X / (cosLat * scale);
    maxLon += PAD_X / (cosLat * scale);
    minLat -= offY / scale;
    maxLat += offY / scale;
    const stepDeg = maxLon - minLon > 30 ? 10 : 5;
    const latLines: number[] = [];
    for (let a = Math.ceil(minLat / stepDeg) * stepDeg; a <= maxLat; a += stepDeg) latLines.push(a);
    const lonLines: number[] = [];
    for (let o = Math.ceil(minLon / stepDeg) * stepDeg; o <= maxLon; o += stepDeg) lonLines.push(o);
    grid = (
      <g aria-hidden>
        {latLines.map((a) => {
          const y = toXY(a, minLon)[1];
          return (
            <g key={`lat${a}`}>
              <line x1={0} y1={y} x2={W} y2={y} className={s.grid} />
              <text x={4} y={y - 4} className={s.ringLabel}>
                {a}°N
              </text>
            </g>
          );
        })}
        {lonLines.map((o) => {
          const x = toXY(minLat, o)[0];
          return (
            <g key={`lon${o}`}>
              <line x1={x} y1={0} x2={x} y2={H} className={s.grid} />
              <text x={x + 4} y={H - 6} className={s.ringLabel}>
                {Math.abs(o)}°W
              </text>
            </g>
          );
        })}
        <g transform={`translate(${W - 22} 22)`} className={s.north}>
          <path d="M0 -12 L5 2 L0 -1 L-5 2 Z" />
          <text x={0} y={14} textAnchor="middle">
            N
          </text>
        </g>
      </g>
    );
    label = `Schematic map of ${pins.length} ${pins.length === 1 ? "store" : "stores"} across the country.`;
  }

  const active = placed.find((c) => c.members.some((m) => m.id === activeId));

  // City labels (overview only): try right, left, below, above; skip a label that would collide.
  const halfW = (c: Placed) => (c.members.length === 1 ? 11 : Math.max(26, clusterLabel(c.members.map((m) => m.n)).length * 7 + 12) / 2);
  const cityLabels = new Map<Placed, { x: number; y: number; anchor: "start" | "end" | "middle" }>();
  if (!origin) {
    type Box = [number, number, number, number];
    const boxes: Box[] = placed.map((c) => [c.x - halfW(c) - 2, c.y - 13, c.x + halfW(c) + 2, c.y + 13]);
    const hit = (b: Box) => b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 14 || boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    for (const c of placed) {
      const text = c.members[0].store.city;
      const tw = text.length * 5.6 + 2;
      const hw = halfW(c);
      const mid = Math.min(Math.max(c.x, tw / 2 + 3), W - tw / 2 - 3);
      const options: { x: number; y: number; anchor: "start" | "end" | "middle"; box: Box }[] = [
        { x: c.x + hw + 5, y: c.y + 3, anchor: "start", box: [c.x + hw + 5, c.y - 6, c.x + hw + 5 + tw, c.y + 5] },
        { x: c.x - hw - 5, y: c.y + 3, anchor: "end", box: [c.x - hw - 5 - tw, c.y - 6, c.x - hw - 5, c.y + 5] },
        { x: mid, y: c.y + 24, anchor: "middle", box: [mid - tw / 2, c.y + 15, mid + tw / 2, c.y + 26] },
        { x: mid, y: c.y - 16, anchor: "middle", box: [mid - tw / 2, c.y - 25, mid + tw / 2, c.y - 14] },
      ];
      const pick = options.find((o) => !hit(o.box));
      if (pick) {
        boxes.push(pick.box);
        cityLabels.set(c, { x: pick.x - c.x, y: pick.y - c.y, anchor: pick.anchor });
      }
    }
  }

  return (
    <figure className={s.figure}>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.svg} role="img" aria-label={label}>
        <rect x={0.5} y={0.5} width={W - 1} height={H - 1} className={s.frame} />
        {grid}
        {originXY && (
          <g transform={`translate(${originXY[0]} ${originXY[1]})`} aria-hidden>
            <circle r={20} className={s.originHalo} />
            <circle r={5} className={s.originDot} />
          </g>
        )}
        {placed.map((c) => {
          const ns = c.members.map((m) => m.n);
          const text = clusterLabel(ns);
          const isActive = c === active;
          const isStore = c.members.every((m) => m.store.kind === "UtkarshMobile store");
          const w = c.members.length === 1 ? 0 : Math.max(26, text.length * 7 + 12);
          return (
            <g key={c.members[0].id} transform={`translate(${c.x} ${c.y})`} className={s.pinWrap} onClick={() => onPick(c.members[0].id)}>
              <title>{c.members.map((m) => `${m.n}. ${m.store.name}`).join("\n")}</title>
              <g className={`${s.pin} ${isStore ? s.store : s.retailer} ${isActive ? s.active : ""}`}>
                {c.members.length === 1 ? <circle r={11} /> : <rect x={-w / 2} y={-11} width={w} height={22} rx={11} />}
                <text y={4} textAnchor="middle">
                  {text}
                </text>
              </g>
              {!isActive && cityLabels.has(c) && (
                <text x={cityLabels.get(c)!.x} y={cityLabels.get(c)!.y} textAnchor={cityLabels.get(c)!.anchor} className={s.cityLabel}>
                  {c.members[0].store.city}
                </text>
              )}
            </g>
          );
        })}
        {active && <Tag x={active.x} y={active.y} wide={active.members.length > 1 ? Math.max(26, clusterLabel(active.members.map((m) => m.n)).length * 7 + 12) / 2 : 11} text={(active.members.find((m) => m.id === activeId) ?? active.members[0]).store.name} H={H} />}
        {originXY && (
          <text x={originXY[0]} y={originXY[1] + 36} textAnchor="middle" className={s.originLabel} aria-hidden>
            {origin!.label}
          </text>
        )}
      </svg>
      <figcaption className={s.legend}>
        <span className={s.key}>
          <i className={`${s.keyDot} ${s.keyStore}`} /> UtkarshMobile store
        </span>
        <span className={s.key}>
          <i className={s.keyDot} /> Authorized retailer
        </span>
        {origin && (
          <span className={s.key}>
            <i className={`${s.keyDot} ${s.keyOrigin}`} /> Your search
          </span>
        )}
        <span className={s.note}>{note ?? "Schematic map, north up. Sample locations."}</span>
      </figcaption>
    </figure>
  );
}

function Tag({ x, y, wide, text, H }: { x: number; y: number; wide: number; text: string; H: number }) {
  const tw = Math.min(W - 8, text.length * 6.4 + 16);
  const tx = Math.min(Math.max(4, x - tw / 2), W - tw - 4);
  const above = y - wide * 1.2 - 30;
  const ty = above >= 4 ? above : Math.min(H - 26, y + wide * 1.2 + 8);
  return (
    <g className={s.tag} aria-hidden>
      <rect x={tx} y={ty} width={tw} height={22} rx={2} />
      <text x={tx + 8} y={ty + 15}>
        {text}
      </text>
    </g>
  );
}
