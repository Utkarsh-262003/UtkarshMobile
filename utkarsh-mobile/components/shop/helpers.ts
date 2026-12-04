/* Small plain helpers shared by the Shop pages (safe on server and client). */
import type { CartLine, LineStatus, Phone, PortIn, Tone } from "@/lib/types";
import { money } from "@/lib/pricing";
import { onlyDigits } from "@/lib/data/test-values";

/** "−$15": a saving, with a real minus sign. */
export function less(n: number): string {
  return "−" + money(n);
}

export const EMPTY_PORT: PortIn = { number: "", carrier: "", accountNumber: "", pin: "" };

export type PortErrors = Partial<Record<keyof PortIn, string>>;

/** Field-level checks for a number transfer. An empty object means it is complete. */
export function portErrors(port: PortIn | null): PortErrors {
  if (!port) return {};
  const e: PortErrors = {};
  if (onlyDigits(port.number).length !== 10) e.number = "Enter the 10-digit number you want to keep.";
  if (!port.carrier.trim()) e.carrier = "Enter the carrier you're leaving.";
  if (port.accountNumber.trim().length < 4) e.accountNumber = "Enter the account number from your current carrier.";
  if (!/^\d{4,10}$/.test(port.pin.trim())) e.pin = "The transfer PIN is 4 to 10 digits.";
  return e;
}

export function hasPortErrors(port: PortIn | null): boolean {
  return Object.keys(portErrors(port)).length > 0;
}

/** Index of the first cart line with an unfinished transfer, or -1. */
export function firstIncompletePort(lines: CartLine[]): number {
  return lines.findIndex((l) => hasPortErrors(l.port));
}

/** Mirrors placeOrder(): transfer → porting, eSIM → active, SIM card → pending activation. */
export function statusForLine(line: CartLine): LineStatus {
  return line.port ? "porting" : line.sim === "esim" ? "active" : "pending-activation";
}

export const STATUS_LABEL: Record<LineStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  "pending-activation": { label: "Activate on arrival", tone: "warning" },
  porting: { label: "Transferring", tone: "neutral" },
  suspended: { label: "Suspended", tone: "error" },
};

export const SIM_LABEL = { esim: "eSIM", psim: "SIM card" } as const;

/** Formats digits as a card number in groups of four. */
export function formatCardNumber(v: string): string {
  return onlyDigits(v)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Formats an expiry as MM/YY while typing. */
export function formatExpiry(v: string): string {
  const d = onlyDigits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** The colour a phone is shown in on lists (its second colour, for variety), and the configurator's default. */
export function featuredColorId(phone: Phone): string {
  return (phone.colors[1] ?? phone.colors[0]).id;
}
