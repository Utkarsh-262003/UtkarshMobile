import { TEST, onlyDigits } from "@/lib/data/test-values";

/** One-click IMEIs, one per sample verdict. */
export const IMEI_TESTS = [
  { value: TEST.imei.iphone, label: "iPhone" },
  { value: TEST.imei.galaxy, label: "Galaxy" },
  { value: TEST.imei.pixel, label: "Pixel" },
  { value: TEST.imei.older4g, label: "older 4G phone" },
  { value: TEST.imei.locked, label: "locked phone" },
  { value: TEST.imei.incompatible, label: "3G-only phone" },
];

const base = TEST.imei.iphone;
/** IMEIs that show the two input errors: too short, and a wrong check digit. */
export const IMEI_ERROR_TESTS = [
  { value: base.slice(0, 14), label: "too short" },
  { value: base.slice(0, 14) + String((Number(base[14]) + 1) % 10), label: "wrong last digit" },
];

/** 356938035643809 → 35 693803 564380 9 (the usual IMEI grouping). */
export function formatImei(v: string): string {
  const d = onlyDigits(v);
  if (d.length !== 15) return v;
  return `${d.slice(0, 2)} ${d.slice(2, 8)} ${d.slice(8, 14)} ${d.slice(14)}`;
}
