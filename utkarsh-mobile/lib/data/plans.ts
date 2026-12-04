import type { Plan, PlanId } from "../types";

/** SAMPLE pricing for the demo. Every plan includes unlimited talk & text. */
export const PLANS: Plan[] = [
  {
    id: "local",
    name: "Local",
    tagline: "Light use, lowest bill.",
    price: 15,
    dataGB: 5,
    hotspotGB: 0,
    color: "--route-local",
    features: ["5 GB high-speed data", "Unlimited talk & text", "Wi-Fi calling", "5G access"],
    conditions: ["After 5 GB, data slows to 256 kbps until your next cycle.", "Hotspot not included."],
  },
  {
    id: "metro",
    name: "Metro",
    tagline: "The everyday plan.",
    price: 25,
    dataGB: 15,
    hotspotGB: 5,
    color: "--route-metro",
    features: ["15 GB high-speed data", "5 GB hotspot", "Unlimited talk & text", "Wi-Fi calling", "Visual voicemail"],
    conditions: ["After 15 GB, data slows to 512 kbps until your next cycle."],
  },
  {
    id: "express",
    name: "Express",
    tagline: "Streaming without the math.",
    price: 35,
    dataGB: 40,
    hotspotGB: 15,
    color: "--route-express",
    features: ["40 GB high-speed data", "15 GB hotspot", "Texting to 200+ countries", "HD video", "Visual voicemail"],
    conditions: ["After 40 GB, data slows to 1 Mbps until your next cycle."],
  },
  {
    id: "first",
    name: "First Class",
    tagline: "Unlimited, top priority.",
    price: 50,
    dataGB: null,
    hotspotGB: 30,
    color: "--route-first",
    features: ["Unlimited data, priority to 60 GB", "30 GB hotspot", "Calls & texts to Mexico and Canada", "Roaming in Mexico and Canada", "Everything in Express"],
    conditions: ["After 60 GB in a cycle, data may slow when the network is busy."],
  },
];

export const PLAN_BY_ID: Record<PlanId, Plan> = Object.fromEntries(PLANS.map((p) => [p.id, p])) as Record<PlanId, Plan>;

export function getPlan(id: PlanId): Plan {
  return PLAN_BY_ID[id];
}

/** Included on every plan: used on the plans and home pages. */
export const EVERY_PLAN = [
  "Unlimited nationwide talk & text",
  "5G where available, 4G LTE everywhere else",
  "No annual contract, no credit check",
  "Keep your number; we handle the transfer",
  "eSIM in minutes or a SIM card by mail",
  "Wi-Fi calling and texting",
];

export function dataLabel(plan: Plan): string {
  return plan.dataGB === null ? "Unlimited" : `${plan.dataGB} GB`;
}
