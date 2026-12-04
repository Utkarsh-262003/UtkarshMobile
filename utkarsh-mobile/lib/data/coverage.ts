/** SAMPLE coverage estimates. Not real network data. */

export type Network = "5G Ultra" | "5G" | "4G LTE";
export type Strength = "strong" | "good" | "partial" | "limited";

export interface CoverageResult {
  zip: string;
  city: string;
  state: string;
  network: Network;
  outdoor: Strength;
  indoor: Strength;
  /** Typical download range in Mbps (sample). */
  downMbps: [number, number];
  lat: number;
  lon: number;
  note: string;
}

const KNOWN: Record<string, Omit<CoverageResult, "zip">> = {
  "78701": { city: "Austin", state: "TX", network: "5G Ultra", outdoor: "strong", indoor: "strong", downMbps: [180, 620], lat: 30.27, lon: -97.74, note: "Dense 5G Ultra downtown, strong inside most buildings." },
  "10001": { city: "New York", state: "NY", network: "5G Ultra", outdoor: "strong", indoor: "good", downMbps: [150, 540], lat: 40.75, lon: -73.99, note: "5G Ultra across Midtown; deep interiors may drop to 5G." },
  "60601": { city: "Chicago", state: "IL", network: "5G Ultra", outdoor: "strong", indoor: "good", downMbps: [140, 500], lat: 41.88, lon: -87.62, note: "Strong in the Loop and along the lakefront." },
  "94103": { city: "San Francisco", state: "CA", network: "5G", outdoor: "strong", indoor: "good", downMbps: [90, 320], lat: 37.77, lon: -122.41, note: "5G throughout SoMa; hills can shadow signal." },
  "33101": { city: "Miami", state: "FL", network: "5G", outdoor: "strong", indoor: "good", downMbps: [80, 300], lat: 25.78, lon: -80.2, note: "5G across downtown and the beaches." },
  "30303": { city: "Atlanta", state: "GA", network: "5G Ultra", outdoor: "strong", indoor: "strong", downMbps: [160, 560], lat: 33.75, lon: -84.39, note: "5G Ultra downtown and Midtown." },
  "98101": { city: "Seattle", state: "WA", network: "5G", outdoor: "strong", indoor: "good", downMbps: [90, 340], lat: 47.61, lon: -122.33, note: "5G downtown; good indoor coverage." },
  "80202": { city: "Denver", state: "CO", network: "5G", outdoor: "good", indoor: "good", downMbps: [70, 260], lat: 39.75, lon: -105.0, note: "5G in the city; mountains drop to LTE quickly." },
  "59330": { city: "Glendive", state: "MT", network: "4G LTE", outdoor: "good", indoor: "partial", downMbps: [12, 60], lat: 47.11, lon: -104.71, note: "LTE in town, 5G expected nearby. Wi-Fi calling recommended indoors." },
  "99950": { city: "Ketchikan", state: "AK", network: "4G LTE", outdoor: "partial", indoor: "limited", downMbps: [3, 20], lat: 55.34, lon: -131.65, note: "Limited signal. Check the street you live on before switching." },
};

const REGIONS: [string, string, number, number][] = [
  ["New England", "MA", 42.3, -71.8],
  ["New York & Pennsylvania", "NY", 41.5, -76.0],
  ["Mid-Atlantic", "VA", 38.4, -78.5],
  ["Southeast", "GA", 32.8, -83.6],
  ["Great Lakes", "OH", 40.4, -82.8],
  ["Upper Midwest", "MN", 45.0, -93.6],
  ["Central Plains", "KS", 38.5, -98.4],
  ["South Central", "TX", 31.0, -97.5],
  ["Mountain West", "CO", 39.5, -106.0],
  ["West Coast", "CA", 37.2, -120.0],
];

function hash(s: string): number {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100003;
  return h;
}

export function isZip(v: string): boolean {
  return /^\d{5}$/.test(v) && v !== "00000";
}

/** Looks up a ZIP. Known test ZIPs return fixed results; others get a stable sample estimate. */
export function checkCoverage(zip: string): CoverageResult | null {
  if (!isZip(zip)) return null;
  const known = KNOWN[zip];
  if (known) return { zip, ...known };
  const h = hash(zip);
  const [region, state, lat, lon] = REGIONS[Number(zip[0])];
  const tier = h % 10;
  const network: Network = tier < 3 ? "5G Ultra" : tier < 8 ? "5G" : "4G LTE";
  const outdoor: Strength = tier < 5 ? "strong" : tier < 8 ? "good" : "partial";
  const indoor: Strength = tier < 3 ? "strong" : tier < 7 ? "good" : tier < 9 ? "partial" : "limited";
  const downMbps: [number, number] = network === "5G Ultra" ? [140, 480] : network === "5G" ? [60, 280] : [10, 55];
  return {
    zip,
    city: `${region} area`,
    state,
    network,
    outdoor,
    indoor,
    downMbps,
    lat: lat + ((h % 100) - 50) / 40,
    lon: lon + (((h >> 3) % 100) - 50) / 30,
    note: network === "4G LTE" ? "LTE here today. Wi-Fi calling keeps calls clear indoors." : "5G available around this ZIP code.",
  };
}

export const STRENGTH_LABEL: Record<Strength, string> = { strong: "Strong", good: "Good", partial: "Partial", limited: "Limited" };

/** Metro areas drawn on the coverage map (sample). */
export const METROS = Object.entries(KNOWN).map(([zip, r]) => ({ zip, ...r }));
