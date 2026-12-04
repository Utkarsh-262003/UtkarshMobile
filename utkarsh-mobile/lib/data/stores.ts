/** SAMPLE retail locations. Fictional stores at real city coordinates. */

export interface Store {
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lon: number;
  phone: string;
  hours: string;
  services: ("phones" | "sim" | "refill" | "lifeline" | "repairs")[];
  kind: "UtkarshMobile store" | "Authorized retailer";
}

export const STORES: Store[] = [
  { id: "aus-congress", name: "Congress Ave Wireless", street: "512 Congress Ave", city: "Austin", state: "TX", zip: "78701", lat: 30.268, lon: -97.743, phone: "(512) 555-0110", hours: "Mon–Sat 9–8 · Sun 11–6", services: ["phones", "sim", "refill", "lifeline"], kind: "UtkarshMobile store" },
  { id: "aus-east", name: "East Sixth Mobile", street: "1100 E 6th St", city: "Austin", state: "TX", zip: "78702", lat: 30.264, lon: -97.728, phone: "(512) 555-0111", hours: "Mon–Sat 10–7", services: ["sim", "refill"], kind: "Authorized retailer" },
  { id: "aus-south", name: "South Lamar Phone Co.", street: "2300 S Lamar Blvd", city: "Austin", state: "TX", zip: "78704", lat: 30.245, lon: -97.781, phone: "(512) 555-0112", hours: "Daily 10–8", services: ["phones", "sim", "refill", "repairs"], kind: "Authorized retailer" },
  { id: "aus-north", name: "Burnet Road Market", street: "5400 Burnet Rd", city: "Austin", state: "TX", zip: "78756", lat: 30.325, lon: -97.739, phone: "(512) 555-0113", hours: "Daily 8–10", services: ["refill", "sim"], kind: "Authorized retailer" },
  { id: "nyc-midtown", name: "Midtown Station", street: "350 W 34th St", city: "New York", state: "NY", zip: "10001", lat: 40.752, lon: -73.995, phone: "(212) 555-0120", hours: "Mon–Sat 9–9 · Sun 10–7", services: ["phones", "sim", "refill", "lifeline", "repairs"], kind: "UtkarshMobile store" },
  { id: "nyc-chelsea", name: "Chelsea Cell & Repair", street: "180 8th Ave", city: "New York", state: "NY", zip: "10011", lat: 40.742, lon: -74.0, phone: "(212) 555-0121", hours: "Daily 10–8", services: ["sim", "refill", "repairs"], kind: "Authorized retailer" },
  { id: "chi-loop", name: "Loop Wireless", street: "120 N State St", city: "Chicago", state: "IL", zip: "60601", lat: 41.884, lon: -87.628, phone: "(312) 555-0130", hours: "Mon–Sat 9–8", services: ["phones", "sim", "refill", "lifeline"], kind: "UtkarshMobile store" },
  { id: "chi-pilsen", name: "18th Street Mobile", street: "1250 W 18th St", city: "Chicago", state: "IL", zip: "60608", lat: 41.857, lon: -87.658, phone: "(312) 555-0131", hours: "Daily 10–7", services: ["sim", "refill", "lifeline"], kind: "Authorized retailer" },
  { id: "atl-downtown", name: "Peachtree Connect", street: "75 Peachtree St NE", city: "Atlanta", state: "GA", zip: "30303", lat: 33.756, lon: -84.388, phone: "(404) 555-0140", hours: "Mon–Sat 9–8 · Sun 12–6", services: ["phones", "sim", "refill", "lifeline"], kind: "UtkarshMobile store" },
  { id: "mia-brickell", name: "Brickell Mobile Bar", street: "900 S Miami Ave", city: "Miami", state: "FL", zip: "33130", lat: 25.765, lon: -80.194, phone: "(305) 555-0150", hours: "Daily 10–9", services: ["phones", "sim", "refill"], kind: "Authorized retailer" },
  { id: "den-union", name: "Union Station Wireless", street: "1701 Wynkoop St", city: "Denver", state: "CO", zip: "80202", lat: 39.753, lon: -105.0, phone: "(303) 555-0160", hours: "Mon–Sat 9–7", services: ["phones", "sim", "refill", "repairs"], kind: "UtkarshMobile store" },
  { id: "sea-pike", name: "Pike Street Phones", street: "1500 Pike Pl", city: "Seattle", state: "WA", zip: "98101", lat: 47.609, lon: -122.341, phone: "(206) 555-0170", hours: "Daily 10–7", services: ["sim", "refill"], kind: "Authorized retailer" },
  { id: "sfo-mission", name: "Mission Street Mobile", street: "2200 Mission St", city: "San Francisco", state: "CA", zip: "94110", lat: 37.761, lon: -122.419, phone: "(415) 555-0180", hours: "Daily 10–8", services: ["phones", "sim", "refill", "lifeline"], kind: "Authorized retailer" },
  { id: "gld-main", name: "Glendive General & Phone", street: "220 W Bell St", city: "Glendive", state: "MT", zip: "59330", lat: 47.106, lon: -104.711, phone: "(406) 555-0190", hours: "Mon–Fri 8–6 · Sat 9–2", services: ["sim", "refill", "lifeline"], kind: "Authorized retailer" },
];

export const SERVICE_LABEL: Record<Store["services"][number], string> = {
  phones: "Sells phones",
  sim: "SIM cards",
  refill: "Refills",
  lifeline: "Lifeline help",
  repairs: "Repairs",
};

/** Great-circle distance in miles. */
export function milesBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
