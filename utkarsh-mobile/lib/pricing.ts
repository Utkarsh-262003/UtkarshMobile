import type { CartLine, PlanId } from "./types";
import { getPlan } from "./data/plans";

/** SAMPLE pricing rules for the demo. */
export const MULTI_LINE_MIN = 3;
export const MULTI_LINE_DISCOUNT = 5; // $ off every line when an account has 3+ lines
export const AUTOPAY_DISCOUNT = 2; // $ off every line with autopay
export const TAX_RATE = 0.075; // estimated taxes & fees on the monthly plan total (sample)
export const MAX_LINES = 5;

export function money(n: number, opts: { cents?: boolean } = {}): string {
  const cents = opts.cents ?? !Number.isInteger(n);
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
}

export interface LineQuote {
  planId: PlanId;
  list: number;
  multiLine: number;
  autopay: number;
  price: number;
}

export interface Quote {
  lines: LineQuote[];
  listTotal: number;
  multiLineSavings: number;
  autopaySavings: number;
  monthly: number;
}

/** Price a set of lines. Discounts apply per line; a line never goes below $5. */
export function quote(planIds: PlanId[], autopay: boolean): Quote {
  const multi = planIds.length >= MULTI_LINE_MIN ? MULTI_LINE_DISCOUNT : 0;
  const lines = planIds.map((id) => {
    const list = getPlan(id).price;
    const ml = Math.min(multi, list - 5);
    const ap = autopay ? Math.min(AUTOPAY_DISCOUNT, list - ml - 5) : 0;
    return { planId: id, list, multiLine: ml, autopay: ap, price: list - ml - ap };
  });
  const sum = (f: (l: LineQuote) => number) => lines.reduce((a, l) => a + f(l), 0);
  return {
    lines,
    listTotal: sum((l) => l.list),
    multiLineSavings: sum((l) => l.multiLine),
    autopaySavings: sum((l) => l.autopay),
    monthly: sum((l) => l.price),
  };
}

/** Per-line price for a plan given the number of lines on the account. */
export function perLinePrice(planId: PlanId, lineCount: number, autopay = false): number {
  const q = quote(Array.from({ length: Math.max(1, lineCount) }, () => planId), autopay);
  return q.lines[0].price;
}

export interface CartTotals {
  quote: Quote;
  devices: number;
  tax: number;
  /** First month of service + devices + estimated tax. */
  dueToday: number;
}

export function cartTotals(lines: CartLine[], autopay: boolean): CartTotals {
  const q = quote(lines.map((l) => l.planId), autopay);
  const devices = lines.reduce((a, l) => a + (l.phone?.price ?? 0), 0);
  const tax = round2(q.monthly * TAX_RATE);
  return { quote: q, devices, tax, dueToday: round2(q.monthly + devices + tax) };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
