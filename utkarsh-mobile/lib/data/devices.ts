import { luhnValid, onlyDigits } from "./test-values";

/** SAMPLE compatibility results keyed by the first 8 digits of an IMEI (the TAC). */

export type Verdict = "compatible" | "limited" | "locked" | "incompatible";

export interface DeviceCheck {
  imei: string;
  verdict: Verdict;
  device: string;
  fiveG: boolean;
  volte: boolean;
  esim: boolean;
  unlocked: boolean;
  headline: string;
  detail: string;
}

const TAC: Record<string, Omit<DeviceCheck, "imei">> = {
  "35693803": { verdict: "compatible", device: "Apple iPhone (sample)", fiveG: true, volte: true, esim: true, unlocked: true, headline: "Your iPhone is ready", detail: "5G, HD Voice and eSIM all work. You can switch in minutes with eSIM." },
  "35328115": { verdict: "compatible", device: "Samsung Galaxy (sample)", fiveG: true, volte: true, esim: true, unlocked: true, headline: "Your Galaxy is ready", detail: "5G, HD Voice and eSIM all work." },
  "35846411": { verdict: "compatible", device: "Google Pixel (sample)", fiveG: true, volte: true, esim: true, unlocked: true, headline: "Your Pixel is ready", detail: "5G, HD Voice and eSIM all work." },
  "01326300": { verdict: "limited", device: "Older Android phone (sample)", fiveG: false, volte: true, esim: false, unlocked: true, headline: "Works on 4G LTE", detail: "Calls, texts and LTE data work. No 5G and no eSIM, so you'll need a SIM card." },
  "35209900": { verdict: "locked", device: "Phone locked to another carrier (sample)", fiveG: true, volte: true, esim: true, unlocked: false, headline: "Locked to another carrier", detail: "Ask your current carrier to unlock it. Most unlock paid-off phones within two days." },
  "86799901": { verdict: "incompatible", device: "3G-only phone (sample)", fiveG: false, volte: false, esim: false, unlocked: true, headline: "This phone won't work", detail: "It doesn't support HD Voice (VoLTE), which our network needs for calls." },
};

export type ImeiError = "length" | "checksum";

export function checkImei(input: string): { ok: true; result: DeviceCheck } | { ok: false; error: ImeiError; message: string } {
  const imei = onlyDigits(input);
  if (imei.length !== 15) return { ok: false, error: "length", message: "An IMEI has 15 digits. Dial *#06# to see yours." };
  if (!luhnValid(imei)) return { ok: false, error: "checksum", message: "That IMEI doesn't add up. Check the last digit and try again." };
  const known = TAC[imei.slice(0, 8)];
  if (known) return { ok: true, result: { imei, ...known } };
  return {
    ok: true,
    result: {
      imei,
      verdict: "compatible",
      device: "Unlocked phone (sample)",
      fiveG: true,
      volte: true,
      esim: Number(imei[14]) % 2 === 0,
      unlocked: true,
      headline: "Looks good",
      detail: "This IMEI passes our sample check for 5G and HD Voice.",
    },
  };
}
