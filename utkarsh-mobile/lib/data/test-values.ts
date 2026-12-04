/**
 * Every "Use test value" button reads from here, so the demo never gets stuck.
 * All values are fictional. Phone numbers use the 555-01xx range reserved for fiction.
 */
export const TEST = {
  zip: { strong: "78701", partial: "59330", limited: "99950", city: "10001" },
  imei: {
    iphone: "356938035643809",
    galaxy: "353281152917463",
    pixel: "358464110723158",
    older4g: "013263008372616",
    locked: "352099001761481",
    incompatible: "867999018427356",
  },
  iccid: "8901260123456789011",
  esimCode: "UM-ESIM-4821-7730",
  card: { number: "4242 4242 4242 4242", exp: "12/30", cvc: "123", name: "Avery Patel", zip: "78701" },
  declinedCard: "4000 0000 0000 0002",
  phone: "(512) 555-0142",
  portIn: { number: "(512) 555-0187", carrier: "Previous Carrier", accountNumber: "100200300", pin: "4321" },
  account: { email: "avery@example.com", password: "demo1234", name: "Avery Patel" },
  address: { name: "Avery Patel", street: "200 Congress Ave, Apt 4", city: "Austin", state: "TX", zip: "78701" },
  agent: { id: "AG-2048", pin: "2468", name: "Jordan Lee", store: "Congress Ave Wireless" },
  lifeline: { ref: "LL-4821-73" },
  ticketRef: "UM-7731",
} as const;

/** Luhn check used for IMEI, ICCID and card numbers. */
export function luhnValid(digits: string): boolean {
  const s = digits.replace(/\D/g, "");
  if (s.length < 2) return false;
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    let d = Number(s[s.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

/** Formats 10 digits as (512) 555-0142. Returns input unchanged otherwise. */
export function formatPhone(v: string): string {
  const d = onlyDigits(v).slice(-10);
  if (d.length !== 10) return v;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
