/*
 * Geometry for the schematic coverage map. Plain module (no hooks), so the SVG renders on the server too.
 * Lower 48: Albers equal-area conic (parallels 29.5° and 45.5°), the projection most US maps use.
 * South-east Alaska sits in an inset, as on printed maps. Numbers are rounded so server and client agree.
 */
import { METROS, type Network } from "@/lib/data/coverage";

export const VB_W = 1000;
export const VB_H = 640;

const D = Math.PI / 180;
const P1 = 29.5 * D;
const P2 = 45.5 * D;
const P0 = 37.5 * D;
const L0 = -96 * D;
const N = (Math.sin(P1) + Math.sin(P2)) / 2;
const C = Math.cos(P1) ** 2 + 2 * N * Math.sin(P1);
const R0 = Math.sqrt(C - 2 * N * Math.sin(P0)) / N;

const SCALE = 1220;
const X_MIN = -0.3686;
const Y_MIN = -0.2465;
const PAD_X = 60;
const PAD_Y = 46;

const r1 = (v: number) => Math.round(v * 10) / 10;

function albers(lon: number, lat: number): [number, number] {
  const rho = Math.sqrt(C - 2 * N * Math.sin(lat * D)) / N;
  const theta = N * (lon * D - L0);
  return [rho * Math.sin(theta), -(R0 - rho * Math.cos(theta))];
}

/** Projects a point of the lower 48 into map units. */
function mainland(lon: number, lat: number): [number, number] {
  const [x, y] = albers(lon, lat);
  return [r1(PAD_X + (x - X_MIN) * SCALE), r1(PAD_Y + (y - Y_MIN) * SCALE)];
}

/* ---------- Alaska inset (bottom left, over the Pacific) ---------- */
export const INSET = { x: 24, y: 478, w: 184, h: 128 };
const IN_LON: [number, number] = [-140, -128];
const IN_LAT: [number, number] = [54.2, 58.6];
const IN_COS = Math.cos(56.4 * D);
const IN_K = Math.min(INSET.w / ((IN_LON[1] - IN_LON[0]) * IN_COS), INSET.h / (IN_LAT[1] - IN_LAT[0]));

function inset(lon: number, lat: number): [number, number] {
  const cx = INSET.x + INSET.w / 2;
  const cy = INSET.y + INSET.h / 2;
  const mLon = (IN_LON[0] + IN_LON[1]) / 2;
  const mLat = (IN_LAT[0] + IN_LAT[1]) / 2;
  return [r1(cx + (lon - mLon) * IN_COS * IN_K), r1(cy - (lat - mLat) * IN_K)];
}

function inAlaska(lon: number, lat: number) {
  return lat > 51 || lon < -129;
}

export interface MapPoint {
  x: number;
  y: number;
  inset: boolean;
}

/** One projection for stations and the pin: Alaska goes to the inset, everything else to the mainland. */
export function project(lon: number, lat: number): MapPoint {
  if (inAlaska(lon, lat)) {
    const [x, y] = inset(lon, lat);
    return { x, y, inset: true };
  }
  const [x, y] = mainland(lon, lat);
  return { x: Math.min(VB_W - 12, Math.max(12, x)), y: Math.min(VB_H - 12, Math.max(12, y)), inset: false };
}

/* ---------- graticule ---------- */
const PARALLELS = [25, 30, 35, 40, 45, 50];
const MERIDIANS = [-125, -120, -115, -110, -105, -100, -95, -90, -85, -80, -75, -70, -65];

function polyline(pts: [number, number][]) {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
}

export const PARALLEL_PATHS = PARALLELS.map((lat) => {
  const pts: [number, number][] = [];
  for (let lon = -132; lon <= -60; lon += 2) pts.push(mainland(lon, lat));
  return { lat, d: polyline(pts) };
});

export const MERIDIAN_PATHS = MERIDIANS.map((lon) => ({ lon, d: polyline([mainland(lon, 21), mainland(lon, 53)]) }));

/** Degree labels where lines meet the frame: parallels on the left edge, meridians on the bottom edge. */
export const PARALLEL_LABELS = PARALLELS.map((lat) => {
  let at: [number, number] | null = null;
  for (let lon = -132; lon <= -60; lon += 0.25) {
    const p = mainland(lon, lat);
    if (p[0] >= 10) {
      at = p;
      break;
    }
  }
  const clear = at && at[1] > 24 && at[1] < VB_H - 40 && (at[1] < INSET.y - 8 || at[1] > INSET.y + INSET.h + 16);
  return at && clear ? { text: `${lat}°N`, x: 10, y: r1(at[1] - 6) } : null;
}).filter((l): l is { text: string; x: number; y: number } => !!l);

export const MERIDIAN_LABELS = MERIDIANS.filter((lon) => lon % 10 === 0)
  .map((lon) => {
    const [x1, y1] = mainland(lon, 21);
    const [x2, y2] = mainland(lon, 53);
    const yb = VB_H - 10;
    const x = x1 + ((yb - y1) * (x2 - x1)) / (y2 - y1);
    return { text: `${Math.abs(lon)}°W`, x: r1(x + 6), y: yb };
  })
  .filter((l) => l.x > INSET.x + INSET.w + 8 && l.x < VB_W - 50);

export const INSET_GRID = {
  parallels: [55, 57].map((lat) => polyline([inset(IN_LON[0], lat), inset(IN_LON[1], lat)])),
  meridians: [-136, -132].map((lon) => polyline([inset(lon, IN_LAT[0]), inset(lon, IN_LAT[1])])),
};

/* ---------- stations ---------- */
type Anchor = "start" | "middle" | "end";
const LABEL: Record<string, { dx: number; dy: number; anchor: Anchor }> = {
  "98101": { dx: -20, dy: 4, anchor: "end" },
  "94103": { dx: -14, dy: 36, anchor: "start" },
  "80202": { dx: 18, dy: 22, anchor: "start" },
  "59330": { dx: 0, dy: 28, anchor: "middle" },
  "78701": { dx: 22, dy: 4, anchor: "start" },
  "60601": { dx: -18, dy: 30, anchor: "end" },
  "10001": { dx: 20, dy: 4, anchor: "start" },
  "30303": { dx: 22, dy: 4, anchor: "start" },
  "33101": { dx: 18, dy: 4, anchor: "start" },
  "99950": { dx: 14, dy: 4, anchor: "start" },
};

export interface Station extends MapPoint {
  zip: string;
  city: string;
  state: string;
  network: Network;
  label: { dx: number; dy: number; anchor: Anchor };
}

export const STATIONS: Station[] = METROS.map((m) => ({
  zip: m.zip,
  city: m.city,
  state: m.state,
  network: m.network,
  ...project(m.lon, m.lat),
  label: LABEL[m.zip] ?? { dx: 16, dy: 4, anchor: "start" },
}));

/* ---------- schematic network: octilinear links between stations, like a transit diagram ---------- */
/** "mid" puts the 45° run in the middle; "first"/"last" put it at one end to keep labels clear. */
type Bend = "mid" | "first" | "last";
const LINKS: [string, string, Bend?][] = [
  ["98101", "94103"],
  ["94103", "80202"],
  ["98101", "59330"],
  ["59330", "60601", "last"],
  ["80202", "60601"],
  ["80202", "78701"],
  ["78701", "30303", "first"],
  ["30303", "33101"],
  ["30303", "10001"],
  ["60601", "10001"],
  ["60601", "30303"],
];

function octilinear(a: MapPoint, b: MapPoint, bend: Bend = "mid"): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const diag = Math.min(ax, ay);
  const rest = Math.max(ax, ay) - diag;
  const lead = bend === "first" ? 0 : bend === "last" ? rest : rest / 2;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  // straight run, 45° diagonal, straight run
  const p1: [number, number] = ax >= ay ? [a.x + sx * lead, a.y] : [a.x, a.y + sy * lead];
  const p2: [number, number] = [p1[0] + sx * diag, p1[1] + sy * diag];
  return `M${a.x} ${a.y}L${r1(p1[0])} ${r1(p1[1])}L${r1(p2[0])} ${r1(p2[1])}L${b.x} ${b.y}`;
}

const byZip = Object.fromEntries(STATIONS.map((s) => [s.zip, s]));

export const NETWORK_LINKS = LINKS.filter(([a, b]) => byZip[a] && byZip[b] && !byZip[a].inset && !byZip[b].inset).map(([a, b, bend]) => ({
  id: `${a}-${b}`,
  d: octilinear(byZip[a], byZip[b], bend),
  /** Links that touch an LTE-only station are drawn dashed. */
  lte: byZip[a].network === "4G LTE" || byZip[b].network === "4G LTE",
}));
